const path = require('path');
const vscode = require('vscode');
const { getPreviewHtml } = require('./inPreviewHtml');
const {
  parseInDocument,
  PREVIEW_ROW_COUNT,
  LOAD_BATCH_SIZE,
  serializeTableSection,
  editTableCell
} = require('./inParser');

const VIEW_TYPE = 'inTableEditor.inTableEditor';

class InPreviewProvider {
  constructor(context) {
    this.context = context;
    this.panels = new Map();
    this.cache = new Map();

    this.context.subscriptions.push(
      vscode.workspace.onDidChangeTextDocument((event) => {
        this.handleDocumentChange(event.document);
      })
    );
  }

  async resolveCustomTextEditor(document, webviewPanel) {
    const documentKey = document.uri.toString();

    webviewPanel.webview.options = {
      enableScripts: true
    };
    webviewPanel.webview.html = getPreviewHtml(webviewPanel.webview);

    let panelSet = this.panels.get(documentKey);
    if (!panelSet) {
      panelSet = new Set();
      this.panels.set(documentKey, panelSet);
    }
    panelSet.add(webviewPanel);

    const render = () => {
      const parsed = this.getParsedDocument(document);
      webviewPanel.webview.postMessage(this.buildRenderMessage(document, parsed));
    };

    const subscriptions = [];

    subscriptions.push(
      webviewPanel.webview.onDidReceiveMessage(async (message) => {
        if (message?.type === 'ready') {
          render();
          return;
        }

        if (message?.type === 'loadMore') {
          this.sendMoreRows(document, webviewPanel, message);
          return;
        }

        if (message?.type === 'editCell') {
          await this.applySectionMutation(document, message, (section) =>
            editTableCell(section, message.rowIndex, message.columnIndex, message.value)
          );
          return;
        }

      })
    );

    subscriptions.push(
      webviewPanel.onDidDispose(() => {
        for (const disposable of subscriptions) {
          disposable.dispose();
        }

        const currentPanels = this.panels.get(documentKey);
        if (!currentPanels) {
          return;
        }

        currentPanels.delete(webviewPanel);
        if (!currentPanels.size) {
          this.panels.delete(documentKey);
        }
      })
    );
  }

  getParsedDocument(document) {
    const documentKey = document.uri.toString();
    const cached = this.cache.get(documentKey);

    if (cached && cached.version === document.version) {
      return cached.parsed;
    }

    const format = this.getDocumentFormat(document);
    const parsed = parseInDocument(document.getText(), {
      format,
      fileName: path.basename(document.uri.fsPath)
    });
    this.cache.set(documentKey, {
      version: document.version,
      parsed
    });

    return parsed;
  }

  getDocumentFormat(document) {
    const filePath = document.uri.fsPath.toLowerCase();
    if (filePath.endsWith('.in')) {
      return 'in';
    }
    if (filePath.endsWith('.out')) {
      return 'out';
    }
    return 'generic';
  }

  handleDocumentChange(document) {
    const documentKey = document.uri.toString();
    this.cache.delete(documentKey);

    const panelSet = this.panels.get(documentKey);
    if (!panelSet || !panelSet.size) {
      return;
    }

    const parsed = this.getParsedDocument(document);
    const message = this.buildRenderMessage(document, parsed);

    for (const panel of panelSet) {
      panel.webview.postMessage(message);
    }
  }

  buildRenderMessage(document, parsed) {
    const documentFormat = this.getDocumentFormat(document);
    return {
      type: 'render',
      documentName: path.basename(document.uri.fsPath),
      documentFormat,
      documentKind: parsed.documentKind,
      documentVersion: document.version,
      totalLines: parsed.totalLines,
      totalSections: parsed.sections.length,
      previewRowCount: PREVIEW_ROW_COUNT,
      loadBatchSize: LOAD_BATCH_SIZE,
      sections: parsed.sections.map((section) => this.serializeSection(section, PREVIEW_ROW_COUNT))
    };
  }

  serializeSection(section, rowLimit) {
    const base = {
      id: section.id,
      kind: section.kind,
      title: section.title,
      displayTitle: section.displayTitle,
      displaySubtitle: section.displaySubtitle,
      displayColumns: section.displayColumns,
      displayMode: section.displayMode,
      semanticKind: section.semanticKind,
      groupId: section.groupId,
      groupTitle: section.groupTitle,
      groupKind: section.groupKind,
      groupDefaultCollapsed: section.groupDefaultCollapsed,
      stageNumber: section.stageNumber,
      stickyColumns: section.stickyColumns,
      dimmedColumns: section.dimmedColumns,
      hiddenColumns: section.hiddenColumns,
      editable: section.editable !== false,
      readOnlyReason: section.readOnlyReason,
      sectionTooltip: section.sectionTooltip,
      parameterTooltips: section.parameterTooltips,
      columnTooltips: section.columnTooltips,
      cellTooltipHints: section.cellTooltipHints,
      badges: section.badges,
      emptyState: section.emptyState,
      defaultCollapsed: section.defaultCollapsed,
      breadcrumbs: section.breadcrumbs,
      subtitle: section.subtitle,
      lineStart: section.lineStart,
      lineEnd: section.lineEnd,
      collapsed: section.collapsed,
      rowCount: section.rowCount
    };

    if (section.kind === 'raw') {
      return {
        ...base,
        rawText: section.rawText
      };
    }

    const rows = section.rows.slice(0, rowLimit).map((row) => ({
      values: row.values,
      editableMask: row.editableMask,
      sourceLineNumber: row.sourceLineNumber
    }));

    return {
      ...base,
      columns: section.columns,
      editable: section.editable !== false,
      rows,
      nextOffset: rows.length,
      hasMore: section.rowCount > rows.length
    };
  }

  sendMoreRows(document, webviewPanel, message) {
    const parsed = this.getParsedDocument(document);
    const section = parsed.sections.find((item) => item.id === message.id);

    if (!section || section.kind === 'raw') {
      return;
    }

    const offset = Number.isFinite(message.offset) ? message.offset : 0;
    const limit = Number.isFinite(message.limit) ? message.limit : LOAD_BATCH_SIZE;
    const rows = section.rows.slice(offset, offset + limit).map((row) => ({
      values: row.values,
      editableMask: row.editableMask,
      sourceLineNumber: row.sourceLineNumber
    }));

    webviewPanel.webview.postMessage({
      type: 'appendRows',
      id: section.id,
      rows,
      nextOffset: offset + rows.length,
      hasMore: offset + rows.length < section.rowCount
    });
  }

  async applySectionMutation(document, message, mutateSection) {
    try {
      const parsed = this.getParsedDocument(document);
      const section = parsed.sections.find((item) => item.id === message.sectionId);

      if (!section || section.kind !== 'table') {
        throw new Error('目标表格不存在。');
      }

      if (section.editable === false) {
        throw new Error(section.readOnlyReason || '该分段不可编辑。');
      }

      const nextSection = mutateSection(section);
      const newText = serializeTableSection(nextSection);
      const range = new vscode.Range(
        section.sourceLineStart - 1,
        0,
        section.sourceLineEnd - 1,
        document.lineAt(section.sourceLineEnd - 1).text.length
      );

      const edit = new vscode.WorkspaceEdit();
      edit.replace(document.uri, range, newText);
      const applied = await vscode.workspace.applyEdit(edit);

      if (!applied) {
        throw new Error('写回 .in 文件失败。');
      }
    } catch (error) {
      this.sendEditError(document, message, error);
    }
  }

  sendEditError(document, message, error) {
    const panelSet = this.panels.get(document.uri.toString());
    if (!panelSet) {
      return;
    }

    const payload = {
      type: 'editError',
      sectionId: message.sectionId,
      rowIndex: message.rowIndex,
      columnIndex: message.columnIndex,
      message: error instanceof Error ? error.message : '编辑失败。'
    };

    for (const panel of panelSet) {
      panel.webview.postMessage(payload);
    }
  }
}

module.exports = {
  InPreviewProvider,
  VIEW_TYPE
};

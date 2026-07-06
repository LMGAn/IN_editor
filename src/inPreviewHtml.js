function getPreviewHtml(webview) {
  const nonce = createNonce();

  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>IN 表格编辑器</title>
    <style nonce="${nonce}">
      :root {
        color-scheme: light dark;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        font-family: var(--vscode-font-family);
        color: var(--vscode-editor-foreground);
        background: var(--vscode-editor-background);
      }

      .page {
        max-width: 1700px;
        margin: 0 auto;
        padding: 20px 24px 40px;
      }

      .hero {
        margin-bottom: 20px;
      }

      .hero h1 {
        margin: 0;
        font-size: 22px;
        line-height: 1.3;
      }

      .hero p {
        margin: 8px 0 0;
        color: var(--vscode-descriptionForeground);
      }

      .notice {
        margin-top: 10px;
        padding: 10px 12px;
        border-radius: 8px;
        background: var(--vscode-editorInfo-background);
        color: var(--vscode-editorInfo-foreground);
        display: none;
      }

      .notice.show {
        display: block;
      }

      .section-list {
        display: grid;
        gap: 16px;
      }

      .section-card,
      .group-card {
        border: 1px solid var(--vscode-panel-border);
        border-radius: 10px;
        background: color-mix(in srgb, var(--vscode-editor-background) 92%, var(--vscode-editorWidget-background) 8%);
        overflow: hidden;
      }

      .group-card {
        border-color: color-mix(in srgb, var(--vscode-focusBorder) 45%, var(--vscode-panel-border) 55%);
      }

      .group-head {
        padding: 16px 18px 12px;
        background: color-mix(in srgb, var(--vscode-editorWidget-background) 28%, transparent 72%);
      }

      .group-title {
        margin: 0;
        font-size: 19px;
        line-height: 1.35;
      }

      .group-meta {
        margin-top: 8px;
        color: var(--vscode-descriptionForeground);
        font-size: 12px;
      }

      .group-body {
        display: grid;
        gap: 12px;
        padding: 0 14px 14px;
      }

      .section-card.nested {
        border-radius: 8px;
        background: color-mix(in srgb, var(--vscode-editor-background) 96%, var(--vscode-editorWidget-background) 4%);
      }

      .section-card.nested .section-title {
        font-size: 15px;
      }

      .badge-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 10px;
      }

      .badge {
        border: 1px solid var(--vscode-panel-border);
        border-radius: 999px;
        padding: 2px 8px;
        color: var(--vscode-descriptionForeground);
        background: color-mix(in srgb, var(--vscode-editorWidget-background) 45%, transparent 55%);
        font-size: 12px;
      }

      .section-head {
        padding: 16px 18px 8px;
      }

      .breadcrumbs {
        margin-bottom: 8px;
        color: var(--vscode-descriptionForeground);
        font-size: 12px;
        word-break: break-word;
      }

      .section-title {
        margin: 0;
        font-size: 18px;
        line-height: 1.4;
      }

      .section-subtitle {
        margin-top: 6px;
        color: var(--vscode-descriptionForeground);
        font-size: 13px;
        word-break: break-word;
      }

      .section-meta {
        margin-top: 8px;
        color: var(--vscode-descriptionForeground);
        font-size: 12px;
      }

      details {
        border-top: 1px solid var(--vscode-panel-border);
      }

      summary {
        list-style: none;
        cursor: pointer;
        padding: 12px 18px;
        font-size: 13px;
        color: var(--vscode-textLink-foreground);
        user-select: none;
      }

      summary::-webkit-details-marker {
        display: none;
      }

      .section-body {
        padding: 0 18px 18px;
      }

      .load-more {
        border: 1px solid var(--vscode-button-border, transparent);
        border-radius: 6px;
        background: var(--vscode-button-background);
        color: var(--vscode-button-foreground);
        padding: 8px 12px;
        cursor: pointer;
      }

      .load-more:hover {
        background: var(--vscode-button-hoverBackground);
      }

      .load-more:disabled {
        opacity: 0.7;
        cursor: wait;
      }

      .raw-block {
        margin: 0;
        padding: 16px 18px 18px;
        white-space: pre-wrap;
        word-break: break-word;
        overflow-x: auto;
        font-family: var(--vscode-editor-font-family);
        font-size: 13px;
        line-height: 1.6;
      }

      .table-scroll {
        overflow: auto;
        border: 1px solid var(--vscode-panel-border);
        border-radius: 8px;
      }

      table {
        width: max-content;
        min-width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }

      thead th {
        position: sticky;
        top: 0;
        z-index: 1;
        background: var(--vscode-editorWidget-background);
      }

      th,
      td {
        padding: 8px 10px;
        border-bottom: 1px solid var(--vscode-panel-border);
        border-right: 1px solid var(--vscode-panel-border);
        white-space: nowrap;
        text-align: left;
        vertical-align: middle;
      }

      th:last-child,
      td:last-child {
        border-right: none;
      }

      tbody tr:nth-child(even) {
        background: color-mix(in srgb, var(--vscode-editor-background) 94%, var(--vscode-editorWidget-background) 6%);
      }

      td.numeric,
      th.numeric {
        text-align: right;
        font-variant-numeric: tabular-nums;
      }

      td.cell {
        cursor: text;
        min-width: 72px;
      }

      td.cell:hover {
        outline: 1px solid var(--vscode-focusBorder);
        outline-offset: -1px;
      }

      td.cell.active {
        outline: 2px solid var(--vscode-focusBorder);
        outline-offset: -2px;
      }

      .sticky-row-marker,
      .sticky-data-col {
        position: sticky;
        z-index: 2;
        background: var(--vscode-editor-background);
        box-shadow: 1px 0 0 var(--vscode-panel-border);
      }

      .sticky-row-marker {
        left: 0;
      }

      .sticky-data-col {
        left: 44px;
      }

      thead .sticky-row-marker,
      thead .sticky-data-col {
        z-index: 3;
        background: var(--vscode-editorWidget-background);
      }

      .padding-cell,
      .dimmed-cell {
        color: var(--vscode-descriptionForeground);
        opacity: 0.48;
      }

      td.row-action,
      th.column-action {
        width: 44px;
        min-width: 44px;
        text-align: center;
      }

      .icon-button {
        border: none;
        background: transparent;
        color: var(--vscode-editor-foreground);
        cursor: pointer;
        padding: 0;
        font-size: 14px;
      }

      .cell-input {
        width: 100%;
        border: none;
        outline: none;
        background: transparent;
        color: inherit;
        font: inherit;
        padding: 0;
        margin: 0;
      }

      .preview-shell {
        padding: 0 18px 18px;
      }

      .preview-meta {
        margin-top: 8px;
        color: var(--vscode-descriptionForeground);
        font-size: 12px;
      }

      .empty {
        padding: 32px 18px;
        border: 1px dashed var(--vscode-panel-border);
        border-radius: 10px;
        color: var(--vscode-descriptionForeground);
        text-align: center;
      }

      .has-tooltip {
        text-decoration: underline dotted var(--vscode-descriptionForeground);
        text-underline-offset: 2px;
      }

      th.has-tooltip,
      .key-value-label.has-tooltip,
      .section-title.has-tooltip,
      .compact-raw.has-tooltip {
        cursor: help;
      }

      .key-value-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 10px;
        padding: 0 18px 18px;
      }

      .key-value-item {
        border: 1px solid var(--vscode-panel-border);
        border-radius: 8px;
        padding: 8px 10px;
        background: color-mix(in srgb, var(--vscode-editor-background) 95%, var(--vscode-editorWidget-background) 5%);
      }

      .key-value-label {
        color: var(--vscode-descriptionForeground);
        font-size: 12px;
        margin-bottom: 4px;
      }

      .key-value-value {
        min-height: 20px;
        cursor: text;
        font-family: var(--vscode-editor-font-family);
      }

      .compact-raw {
        margin: 0 18px 18px;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px dashed var(--vscode-panel-border);
        color: var(--vscode-descriptionForeground);
        white-space: pre-wrap;
        font-family: var(--vscode-editor-font-family);
        font-size: 12px;
        line-height: 1.5;
      }
    </style>
  </head>
  <body>
    <div class="page">
      <div class="hero">
        <h1 id="document-name">IN 表格编辑器</h1>
        <p id="document-meta">正在加载…</p>
        <div id="notice" class="notice"></div>
      </div>
      <div id="sections" class="section-list"></div>
    </div>
    <script nonce="${nonce}">
      const vscode = acquireVsCodeApi();
      const state = {
        sections: new Map(),
        order: [],
        expanded: new Map(),
        expandedGroups: new Map(),
        loadBatchSize: 200,
        documentVersion: 0,
        activeEditor: null,
        pendingFocusCell: null
      };

      function el(tagName, className, text) {
        const node = document.createElement(tagName);
        if (className) {
          node.className = className;
        }
        if (text !== undefined) {
          node.textContent = text;
        }
        return node;
      }

      function isNumericCell(value) {
        return /^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[EeDd][+-]?\d+)?$/i.test(String(value).trim());
      }

      function showNotice(message, isError) {
        const node = document.getElementById('notice');
        node.textContent = message;
        node.classList.add('show');
        node.style.background = isError
          ? 'var(--vscode-inputValidation-errorBackground, rgba(255,0,0,0.16))'
          : 'var(--vscode-editorInfo-background)';
        node.style.color = isError
          ? 'var(--vscode-inputValidation-errorForeground, var(--vscode-editor-foreground))'
          : 'var(--vscode-editorInfo-foreground)';

        window.clearTimeout(node._timer);
        node._timer = window.setTimeout(() => {
          node.classList.remove('show');
        }, 2400);
      }

      function formatTooltip(tooltip) {
        if (!tooltip) {
          return '';
        }

        if (typeof tooltip === 'string') {
          return tooltip;
        }

        const lines = [];
        if (tooltip.name || tooltip.variable) {
          lines.push([tooltip.name, tooltip.variable].filter(Boolean).join(' / '));
        }
        if (tooltip.meaning) {
          lines.push(tooltip.meaning);
        }
        if (tooltip.values) {
          lines.push(tooltip.values);
        }
        return lines.filter(Boolean).join('\\n');
      }

      function setTooltip(node, tooltip, options) {
        const text = formatTooltip(tooltip);
        if (!text) {
          return;
        }

        node.title = text;
        node.setAttribute('aria-label', text);
        if (options?.visual !== false) {
          node.classList.add('has-tooltip');
        }
      }

      function getColumnTooltip(section, columnIndex) {
        if (Array.isArray(section.columnTooltips) && section.columnTooltips[columnIndex]) {
          return section.columnTooltips[columnIndex];
        }

        const columns = section.columns || [];
        const key = columns[columnIndex];
        return key && section.parameterTooltips ? section.parameterTooltips[key] : null;
      }

      function getParameterTooltip(section, columnIndex, column) {
        if (section.parameterTooltips && section.parameterTooltips[column]) {
          return section.parameterTooltips[column];
        }

        return getColumnTooltip(section, columnIndex);
      }

      function getCellTooltip(section, row, rowIndex, columnIndex, value) {
        const tooltip = getColumnTooltip(section, columnIndex);
        if (!tooltip) {
          return null;
        }

        if ((section.semanticKind === 'elements' || section.semanticKind === 'outElements' || section.semanticKind === 'waterSurfaceUp' || section.semanticKind === 'waterSurfaceDown' || section.semanticKind === 'outWaterElementUp' || section.semanticKind === 'outWaterElementDown') && String(value).trim() === '-1') {
          return {
            ...tooltip,
            values: [tooltip.values, '当前值 -1 表示填充位或未使用槽位。'].filter(Boolean).join('\\n')
          };
        }

        return tooltip;
      }

      function postEdit(type, payload) {
        vscode.postMessage({
          type,
          baseDocumentVersion: state.documentVersion,
          ...payload
        });
      }

      function beginCellEdit(td, sectionId, rowIndex, columnIndex, currentValue) {
        if (state.activeEditor) {
          finishCellEdit(true);
        }

        td.classList.add('active');
        td.textContent = '';
        const input = el('input', 'cell-input');
        input.type = 'text';
        input.value = currentValue;
        td.appendChild(input);
        input.focus();
        input.select();

        state.activeEditor = {
          td,
          input,
          sectionId,
          rowIndex,
          columnIndex,
          originalValue: currentValue
        };
      }

      function focusPendingCell() {
        const target = state.pendingFocusCell;
        if (!target) {
          return;
        }

        state.pendingFocusCell = null;
        const selector = '[data-row-index="' + target.rowIndex + '"][data-column-index="' + target.columnIndex + '"]';
        const td = target.scope.querySelector(selector);
        if (!td) {
          return;
        }

        beginCellEdit(td, target.sectionId, target.rowIndex, target.columnIndex, td.textContent || '');
      }

      function finishCellEdit(commit, moveNext) {
        const editor = state.activeEditor;
        if (!editor) {
          return;
        }

        const { td, input, sectionId, rowIndex, columnIndex, originalValue } = editor;
        const nextValue = input.value;
        td.classList.remove('active');
        td.replaceChildren();
        td.textContent = commit ? nextValue : originalValue;
        state.activeEditor = null;

        if (commit && nextValue !== originalValue) {
          postEdit('editCell', {
            sectionId,
            rowIndex,
            columnIndex,
            value: nextValue
          });
        }

        if (moveNext) {
          const scope = td.closest('tbody');
          state.pendingFocusCell = scope ? {
            scope,
            sectionId,
            rowIndex,
            columnIndex: columnIndex + 1
          } : null;
          window.requestAnimationFrame(() => {
            focusPendingCell();
          });
          return;
        }

        state.pendingFocusCell = null;
      }

      function makeCell(section, td, rowIndex, columnIndex, value, editable, tooltip) {
        td.classList.add('cell');
        td.textContent = value;
        td.dataset.rowIndex = String(rowIndex);
        td.dataset.columnIndex = String(columnIndex);
        setTooltip(td, tooltip, { visual: false });

        if (editable) {
          td.addEventListener('dblclick', () => {
            beginCellEdit(td, section.id, rowIndex, columnIndex, td.textContent || '');
          });
        }
      }

      function getSectionTitle(section) {
        return section.displayTitle || section.title;
      }

      function getSectionSubtitle(section) {
        return section.displaySubtitle || section.subtitle;
      }

      function getSectionColumns(section) {
        return section.displayColumns || section.columns || [];
      }

      function renderBadgeList(badges) {
        if (!badges || !badges.length) {
          return null;
        }

        const list = el('div', 'badge-list');
        badges.forEach((badge) => {
          list.appendChild(el('span', 'badge', badge));
        });
        return list;
      }

      function isStickyColumn(section, columnIndex) {
        return Array.isArray(section.stickyColumns) && section.stickyColumns[0] === columnIndex;
      }

      function isHiddenColumn(section, columnIndex) {
        return Array.isArray(section.hiddenColumns) && section.hiddenColumns.includes(columnIndex);
      }

      function getVisibleColumnIndexes(section, rows) {
        const columns = getSectionColumns(section);
        const rowWidth = rows && rows.length
          ? Math.max(...rows.map((row) => row.values ? row.values.length : 0))
          : 0;
        const width = Math.max(columns.length, rowWidth);
        const indexes = [];
        for (let index = 0; index < width; index += 1) {
          if (!isHiddenColumn(section, index)) {
            indexes.push(index);
          }
        }
        return indexes;
      }

      function getDisplayColumn(section, columnIndex) {
        const columns = getSectionColumns(section);
        return columns[columnIndex] || 'Value ' + (columnIndex + 1);
      }

      function isDimmedCell(section, columnIndex, value) {
        if (Array.isArray(section.dimmedColumns) && section.dimmedColumns.includes(columnIndex)) {
          return true;
        }

        if ((section.semanticKind === 'elements' || section.semanticKind === 'outElements' || section.semanticKind === 'waterSurfaceUp' || section.semanticKind === 'waterSurfaceDown' || section.semanticKind === 'outWaterElementUp' || section.semanticKind === 'outWaterElementDown') && String(value).trim() === '-1') {
          return true;
        }

        return false;
      }

      function renderTable(section, options) {
        const rows = options?.rows || section.rows;
        const editable = options?.editable !== false && section.editable !== false;
        const showPreviewMeta = Boolean(options?.showPreviewMeta);
        const rowNumberOffset = options?.rowNumberOffset || 0;
        const visibleColumnIndexes = getVisibleColumnIndexes(section, rows);
        const wrapper = el('div', 'table-scroll');
        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const headRow = document.createElement('tr');
        const rowMarker = el('th', 'row-action sticky-row-marker', '#');
        headRow.appendChild(rowMarker);

        visibleColumnIndexes.forEach((columnIndex) => {
          const column = getDisplayColumn(section, columnIndex);
          const th = el('th', isNumericCell(column) ? 'numeric' : '', column);
          setTooltip(th, getColumnTooltip(section, columnIndex));
          if (isStickyColumn(section, columnIndex)) {
            th.classList.add('sticky-data-col');
          }
          if (Array.isArray(section.dimmedColumns) && section.dimmedColumns.includes(columnIndex)) {
            th.classList.add('dimmed-cell');
          }
          headRow.appendChild(th);
        });

        thead.appendChild(headRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        rows.forEach((row, rowIndex) => {
          const tr = document.createElement('tr');
          const rowAction = el('td', 'row-action sticky-row-marker', String(rowNumberOffset + rowIndex + 1));
          rowAction.title = editable ? '双击单元格可编辑。' : '预览前几行，展开后可编辑完整表格。';
          tr.appendChild(rowAction);

          visibleColumnIndexes.forEach((columnIndex) => {
            const cell = row.values[columnIndex] || '';
            const td = el('td', isNumericCell(cell) ? 'numeric' : '', '');
            const tooltip = getCellTooltip(section, row, rowIndex, columnIndex, cell);
            makeCell(section, td, rowIndex, columnIndex, cell, editable && (!row.editableMask || row.editableMask[columnIndex] !== false), tooltip);
            if (isStickyColumn(section, columnIndex)) {
              td.classList.add('sticky-data-col');
            }
            if (isDimmedCell(section, columnIndex, cell)) {
              td.classList.add(String(cell).trim() === '-1' ? 'padding-cell' : 'dimmed-cell');
            }
            tr.appendChild(td);
          });

          tbody.appendChild(tr);
        });

        table.appendChild(tbody);
        wrapper.appendChild(table);

        if (!showPreviewMeta) {
          return wrapper;
        }

        const shell = el('div', 'preview-shell');
        shell.appendChild(wrapper);
        const previewCount = rows.length;
        const remain = Math.max(section.rowCount - previewCount, 0);
        const previewText = remain > 0
          ? '前 ' + previewCount + ' 行可直接编辑，剩余 ' + remain + ' 行可展开后继续查看和编辑。'
          : '当前分段共 ' + previewCount + ' 行，已全部显示且可直接编辑。';
        shell.appendChild(el('div', 'preview-meta', previewText));
        return shell;
      }

      function renderKeyValueSection(section) {
        const columns = getSectionColumns(section);
        const row = section.rows && section.rows[0];
        if (!row) {
          return el('div', 'empty', '没有可展示的参数。');
        }

        const grid = el('div', 'key-value-grid');
        const visibleColumnIndexes = getVisibleColumnIndexes(section, [row]);
        visibleColumnIndexes.forEach((columnIndex) => {
          const column = columns[columnIndex] || 'Value ' + (columnIndex + 1);
          const item = el('div', 'key-value-item');
          const tooltip = getParameterTooltip(section, columnIndex, column);
          const label = el('div', 'key-value-label', column);
          setTooltip(label, tooltip);
          item.appendChild(label);
          const value = el('div', 'key-value-value', '');
          makeCell(section, value, 0, columnIndex, row.values[columnIndex] || '', section.editable !== false && (!row.editableMask || row.editableMask[columnIndex] !== false), tooltip);
          item.appendChild(value);
          grid.appendChild(item);
        });
        return grid;
      }

      function renderRaw(section) {
        if (section.emptyState) {
          return el('div', 'empty', section.emptyState);
        }

        if (section.displayMode === 'rawCompact') {
          const raw = el('pre', 'compact-raw', section.rawText);
          setTooltip(raw, section.sectionTooltip);
          return raw;
        }

        return el('pre', 'raw-block', section.rawText);
      }

      function buildSectionBody(section) {
        const body = el('div', 'section-body');
        body.appendChild(renderTable(section, { editable: true }));

        if (section.hasMore) {
          const remain = section.rowCount - section.nextOffset;
          const button = el('button', 'load-more', '继续加载 ' + Math.min(remain, state.loadBatchSize) + ' 行');
          button.type = 'button';
          button.addEventListener('click', () => {
            button.disabled = true;
            button.textContent = '加载中…';
            vscode.postMessage({
              type: 'loadMore',
              id: section.id,
              offset: section.nextOffset,
              limit: state.loadBatchSize
            });
          });
          body.appendChild(button);
        }

        return body;
      }

      function renderSection(section, nested) {
        if (nested && section.semanticKind === 'stageHeader') {
          return null;
        }

        const card = el('section', 'section-card' + (nested ? ' nested' : ''));
        const head = el('div', 'section-head');

        if (section.breadcrumbs && section.breadcrumbs.length) {
          head.appendChild(el('div', 'breadcrumbs', section.breadcrumbs.join(' / ')));
        }

        const title = el('h2', 'section-title', getSectionTitle(section));
        setTooltip(title, section.sectionTooltip);
        head.appendChild(title);

        const subtitle = getSectionSubtitle(section);
        if (subtitle) {
          head.appendChild(el('div', 'section-subtitle', subtitle));
        }

        const metaText = section.kind === 'raw'
          ? '源文件第 ' + section.lineStart + '-' + section.lineEnd + ' 行 · 原文块'
          : '源文件第 ' + section.lineStart + '-' + section.lineEnd + ' 行 · 已加载 ' + section.rows.length + '/' + section.rowCount + ' 行';
        head.appendChild(el('div', 'section-meta', metaText));
        const badges = renderBadgeList(section.badges);
        if (badges) {
          head.appendChild(badges);
        }
        card.appendChild(head);

        if (section.kind === 'raw') {
          card.appendChild(renderRaw(section));
          return card;
        }

        if (section.displayMode === 'keyValue') {
          card.appendChild(renderKeyValueSection(section));
          return card;
        }

        if (section.rowCount <= 10) {
          card.appendChild(renderTable(section, {
            rows: section.rows,
            editable: true,
            showPreviewMeta: false
          }));
          return card;
        }

        const previewRows = section.rows.slice(0, 10);
        card.appendChild(renderTable(section, {
          rows: previewRows,
          editable: true,
          showPreviewMeta: true
        }));

        const details = document.createElement('details');
        const initialExpanded = state.expanded.has(section.id)
          ? state.expanded.get(section.id)
          : section.defaultCollapsed === false;
        details.open = initialExpanded;

        const summary = el('summary', '', details.open ? '收起完整编辑表格' : '展开完整编辑表格');
        let body = null;

        const ensureBody = () => {
          if (!body) {
            body = buildSectionBody(section);
            details.appendChild(body);
          }
        };

        details.appendChild(summary);

        if (details.open) {
          ensureBody();
        }

        details.addEventListener('toggle', () => {
          state.expanded.set(section.id, details.open);
          summary.textContent = details.open ? '收起表格' : '展开表格';
          if (details.open) {
            ensureBody();
          }
        });

        card.appendChild(details);
        return card;
      }

      function buildRenderItems() {
        const items = [];

        for (const id of state.order) {
          const section = state.sections.get(id);
          if (!section) {
            continue;
          }

          if (!section.groupId) {
            items.push({ type: 'section', section });
            continue;
          }

          const last = items[items.length - 1];
          if (last && last.type === 'group' && last.id === section.groupId) {
            last.sections.push(section);
            last.lineEnd = section.lineEnd;
            continue;
          }

          items.push({
            type: 'group',
            id: section.groupId,
            title: section.groupTitle || section.groupId,
            kind: section.groupKind,
            defaultCollapsed: Boolean(section.groupDefaultCollapsed),
            lineStart: section.lineStart,
            lineEnd: section.lineEnd,
            sections: [section]
          });
        }

        return items;
      }

      function renderGroup(group) {
        const card = el('section', 'group-card');
        const head = el('div', 'group-head');
        head.appendChild(el('h2', 'group-title', group.title));
        head.appendChild(el('div', 'group-meta', '源文件第 ' + group.lineStart + '-' + group.lineEnd + ' 行 · ' + group.sections.length + ' 个分段'));

        const groupBadges = [];
        if (group.kind === 'stage') {
          groupBadges.push('阶段数据');
        }
        if (group.kind === 'global') {
          groupBadges.push('全局参数');
        }
        if (group.kind === 'terminal') {
          groupBadges.push('终端块');
        }
        if (group.kind === 'outConfiguration') {
          groupBadges.push('输出配置');
        }
        if (group.kind === 'outModel') {
          groupBadges.push('模型回显');
        }
        if (group.kind === 'outWater') {
          groupBadges.push('水面单元');
        }
        if (group.kind === 'outConstruction') {
          groupBadges.push('施工结果');
        }
        const badges = renderBadgeList(groupBadges);
        if (badges) {
          head.appendChild(badges);
        }
        card.appendChild(head);

        const details = document.createElement('details');
        const initialExpanded = state.expandedGroups.has(group.id)
          ? state.expandedGroups.get(group.id)
          : !group.defaultCollapsed;
        details.open = initialExpanded;
        const summary = el('summary', '', details.open ? '收起分组' : '展开分组');
        let body = null;

        const ensureBody = () => {
          if (body) {
            return;
          }
          body = el('div', 'group-body');
          group.sections.forEach((section) => {
            const rendered = renderSection(section, true);
            if (rendered) {
              body.appendChild(rendered);
            }
          });
          if (!body.children.length) {
            body.appendChild(el('div', 'empty', '该分组没有可展开的数据。'));
          }
          details.appendChild(body);
        };

        details.appendChild(summary);
        if (details.open) {
          ensureBody();
        }
        details.addEventListener('toggle', () => {
          state.expandedGroups.set(group.id, details.open);
          summary.textContent = details.open ? '收起分组' : '展开分组';
          if (details.open) {
            ensureBody();
          }
        });
        card.appendChild(details);
        return card;
      }

      function updateHeader(message) {
        document.getElementById('document-name').textContent = message.documentName || 'IN 表格编辑器';
        const meta = message.documentFormat === 'out'
          ? '共 ' + message.totalLines + ' 行，识别出 ' + message.totalSections + ' 个输出分段。已按输出报告结构分组展示。'
          : '共 ' + message.totalLines + ' 行，识别出 ' + message.totalSections + ' 个分段。双击单元格可编辑。';
        document.getElementById('document-meta').textContent = meta;
      }

      function rebuild() {
        const container = document.getElementById('sections');
        container.replaceChildren();

        if (!state.order.length) {
          container.appendChild(el('div', 'empty', '没有识别到可展示的分段。'));
          return;
        }

        for (const item of buildRenderItems()) {
          if (item.type === 'group') {
            container.appendChild(renderGroup(item));
          } else {
            container.appendChild(renderSection(item.section, false));
          }
        }
      }

      document.addEventListener('keydown', (event) => {
        if (!state.activeEditor) {
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          finishCellEdit(true, false);
          return;
        }

        if (event.key === 'Tab') {
          event.preventDefault();
          finishCellEdit(true, true);
          return;
        }

        if (event.key === 'Escape') {
          event.preventDefault();
          finishCellEdit(false, false);
        }
      });

      window.addEventListener('click', (event) => {
        if (!state.activeEditor) {
          return;
        }

        if (!state.activeEditor.td.contains(event.target)) {
          finishCellEdit(true, false);
        }
      });

      window.addEventListener('message', (event) => {
        const message = event.data;

        if (message.type === 'render') {
          state.sections = new Map(message.sections.map((section) => [section.id, section]));
          state.order = message.sections.map((section) => section.id);
          state.loadBatchSize = message.loadBatchSize || 200;
          state.documentVersion = message.documentVersion || 0;
          state.activeEditor = null;
          updateHeader(message);
          rebuild();
          return;
        }

        if (message.type === 'appendRows') {
          const section = state.sections.get(message.id);
          if (!section) {
            return;
          }

          section.rows = section.rows.concat(message.rows);
          section.nextOffset = message.nextOffset;
          section.hasMore = message.hasMore;
          state.sections.set(section.id, section);
          rebuild();
          return;
        }

        if (message.type === 'editError') {
          showNotice(message.message || '编辑失败。', true);
        }
      });

      vscode.postMessage({ type: 'ready' });
    </script>
  </body>
</html>`;
}

function createNonce() {
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

module.exports = {
  getPreviewHtml
};

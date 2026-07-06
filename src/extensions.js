const vscode = require('vscode');
const { InPreviewProvider, VIEW_TYPE } = require('./inPreviewProvider');

function activate(context) {
  const provider = new InPreviewProvider(context);

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(VIEW_TYPE, provider, {
      webviewOptions: { retainContextWhenHidden: true },
      supportsMultipleEditorsPerDocument: false
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('inTableEditor.openInTableEditor', async (resource) => {
      const uri = resource ?? vscode.window.activeTextEditor?.document?.uri;

      if (!uri) {
        await vscode.window.showInformationMessage('请先打开 .in 或 .out 文件。');
        return;
      }

      const ext = uri.fsPath.toLowerCase();
      if (uri.scheme !== 'file' || (!ext.endsWith('.in') && !ext.endsWith('.out'))) {
        await vscode.window.showInformationMessage('当前只支持 .in 和 .out 文件。');
        return;
      }

      await vscode.commands.executeCommand('vscode.openWith', uri, VIEW_TYPE);
    })
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};

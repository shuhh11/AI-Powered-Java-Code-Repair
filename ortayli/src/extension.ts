// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "ortayli" is now active!');

	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('ortayli.helloWorld', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showWarningMessage('No active editor found. Open a file and try again.');
			return;
		}

		const cursorDescriptions = editor.selections.map((selection, index) => {
			const position = selection.active;
			return `Cursor ${index + 1}: line ${position.line + 1}, column ${position.character + 1}`;
		});

		const functionDescriptions = editor.selections.map((selection, index) => {
			const position = selection.active;
			const wordRange = editor.document.getWordRangeAtPosition(position);
			const word = wordRange ? editor.document.getText(wordRange) : 'No word';
			return `Cursor ${index + 1}: word "${word}" at line ${position.line + 1}, column ${position.character + 1}`;
		});

		const message = functionDescriptions.join('\n');


		vscode.window.showInformationMessage(message);
	});

	context.subscriptions.push(disposable);
}

// This method is called when your extension is deactivated
export function deactivate() {}

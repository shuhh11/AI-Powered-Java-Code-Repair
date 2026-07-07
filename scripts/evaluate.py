#!/usr/bin/env python3
"""
evaluate.py

Interactive CLI script to evaluate LLM outputs for Java syntax correction.

It looks for generated CSV files in `data/llm_results/`.
It compares the `ai_generated_function` against the `ground_truth_function` by:
 1. Checking if the AI output parses successfully (valid syntax).
 2. Comparing the AST of the AI output to the AST of the ground truth (exact structural match).

Usage:
    python evaluate.py
"""
import csv
import sys
import os
import time
import argparse
from collections import defaultdict
from datetime import datetime

try:
    import javalang
except ImportError:
    print("ERROR: javalang not installed. Please activate your venv and run: pip install javalang")
    sys.exit(1)


def parse_java_function(code: str):
    """
    Try to parse a Java function by wrapping it in a class.
    Returns (success: bool, tree_or_error: javalang.tree.Node | str).
    """
    wrapped = f"class Wrapper {{\n{code}\n}}"
    try:
        tree = javalang.parse.parse(wrapped)
        return True, tree
    except Exception as e:
        return False, str(e)


def compare_ast(tree1, tree2) -> bool:
    """
    Compare two javalang ASTs for exact structural equality.
    Using str() handles ignoring node line/col token positions
    while perfectly capturing deep AST structure.
    """
    if tree1 is None and tree2 is None:
        return True
    if tree1 is None or tree2 is None:
        return False
    return str(tree1) == str(tree2)


def calculate_batch_reward(predictions: list, ground_truths: list) -> float:
    """
    Programmatic reward function for Optuna.
    Takes a list of predicted Java functions and ground truth Java functions.
    Reward per example:
      +1.0 if prediction parses (compiles).
      +0.1 if prediction AST exactly matches ground truth AST.
    Returns a single float bounded between [0.0, 1.0], representing the 
    normalized total score across the entire batch.
    """
    if not predictions or len(predictions) != len(ground_truths):
        return 0.0
    
    total_score = 0.0
    
    for pred_code, gt_code in zip(predictions, ground_truths):
        # 1. Check if prediction parses
        pred_ok, pred_tree = parse_java_function(pred_code)
        if pred_ok:
            total_score += 1.0
            
            # 2. Check if AST exactly matches
            gt_ok, gt_tree = parse_java_function(gt_code)
            if gt_ok and compare_ast(pred_tree, gt_tree):
                total_score += 0.1
                
    max_possible_score = len(predictions) * 1.1
    normalized_score = total_score / max_possible_score
    
    return normalized_score


def calculate_csv_reward(filepath: str) -> float:
    """
    Reads a CSV (with 'ai_generated_function' and 'ground_truth_function' columns)
    and returns the normalized reward score [0.0, 1.0].
    """
    predictions = []
    ground_truths = []
    
    with open(filepath, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            predictions.append(row.get('ai_generated_function', ''))
            ground_truths.append(row.get('ground_truth_function', ''))
            
    return calculate_batch_reward(predictions, ground_truths)


def select_file_interactive(folder: str) -> str:
    """Interactive CLI prompt to select a CSV file from a folder."""
    print(f"\nScanning '{folder}' for results...")
    
    if not os.path.exists(folder):
        print(f"Error: Folder '{folder}' does not exist.")
        sys.exit(1)

    files = [f for f in os.listdir(folder) if f.endswith('.csv')]
    
    if not files:
        print(f"No CSV files found in '{folder}'. Please run inference first.")
        sys.exit(1)

    print("\nAvailable Evaluation Files:")
    for i, f in enumerate(files, 1):
        print(f"  [{i}] {f}")
    
    print(f"  [0] Exit")

    while True:
        try:
            choice = int(input("\nSelect a file to evaluate (number): "))
            if choice == 0:
                print("Exiting.")
                sys.exit(0)
            if 1 <= choice <= len(files):
                return os.path.join(folder, files[choice - 1])
            else:
                print("Invalid selection. Try again.")
        except ValueError:
            print("Please enter a valid number.")


def evaluate_file(filepath: str, output_folder: str):
    """Evaluates a selected CSV file and writes a report."""
    filename = os.path.basename(filepath)
    print(f"\n{'='*70}")
    print(f"  EVALUATING: {filename}")
    print(f"{'='*70}\n")

    total = 0
    compiled_count = 0
    exact_match_count = 0
    failed_to_compile = []
    compiled_but_mismatched = []

    with open(filepath, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        
        if 'ground_truth_function' not in reader.fieldnames or 'ai_generated_function' not in reader.fieldnames:
            print(f"Error: Invalid CSV format. Expected columns: 'ground_truth_function', 'ai_generated_function'")
            sys.exit(1)

        for idx, row in enumerate(reader, 1):
            total += 1
            gt_code = row['ground_truth_function']
            ai_code = row['ai_generated_function']

            # Parse GT (should always succeed, but we do it to get the AST)
            gt_ok, gt_tree = parse_java_function(gt_code)
            if not gt_ok:
                print(f"  [!] Warning: Ground truth at row {idx} failed to parse! This shouldn't happen.")
                continue

            # Parse AI Output
            ai_ok, ai_tree_or_err = parse_java_function(ai_code)

            if ai_ok:
                compiled_count += 1
                
                # Direct AST Comparison
                if compare_ast(gt_tree, ai_tree_or_err):
                    exact_match_count += 1
                    status = "✓ VALID (Exact AST Match)"
                else:
                    compiled_but_mismatched.append((idx, ai_code))
                    status = "⚠ VALID (Compiles, but AST mismatch with ground truth)"
            else:
                failed_to_compile.append((idx, ai_code, ai_tree_or_err))
                status = f"✗ INVALID (Syntax Error: {ai_tree_or_err})"

            print(f"  Example {idx:>3}: {status}")

    # Generate Report
    compile_rate = (compiled_count / total * 100) if total else 0
    match_rate = (exact_match_count / total * 100) if total else 0

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    report_filename = f"report_{filename.replace('.csv', '')}_{timestamp}.txt"
    report_path = os.path.join(output_folder, report_filename)

    os.makedirs(output_folder, exist_ok=True)

    with open(report_path, 'w', encoding='utf-8') as rf:
        rf.write(f"EVALUATION SUMMARY REPORT\n")
        rf.write(f"{'='*70}\n")
        rf.write(f"Target File:      {filename}\n")
        rf.write(f"Date Evaluated:   {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        rf.write(f"Total Examples:   {total}\n")
        rf.write(f"Compile Rate:     {compiled_count}/{total} ({compile_rate:.1f}%)\n")
        rf.write(f"Exact Match Rate: {exact_match_count}/{total} ({match_rate:.1f}%)\n")
        rf.write(f"{'='*70}\n\n")

        if failed_to_compile:
            rf.write("--- FAILURES (Syntax Errors) ---\n")
            for idx, code, err in failed_to_compile:
                rf.write(f"\n[Example {idx}] Failed to parse:\n")
                rf.write(f"Error: {err}\n")
                rf.write(f"Code:\n{code}\n")
            rf.write("\n")

        if compiled_but_mismatched:
            rf.write("--- MISMATCHES (Valid Syntax, but different AST) ---\n")
            for idx, code in compiled_but_mismatched:
                rf.write(f"\n[Example {idx}] AST did not match Ground Truth:\n")
                rf.write(f"Code:\n{code}\n")
            rf.write("\n")

    print(f"\n{'─'*70}")
    print(f"  FINAL SUMMARY")
    print(f"{'─'*70}")
    print(f"  Total Examples:     {total}")
    print(f"  Compile Success:    {compile_rate:.1f}%")
    print(f"  Exact AST Match:    {match_rate:.1f}%")
    print(f"\n  Report saved to: {report_path}")
    print(f"{'='*70}")


def main():
    parser = argparse.ArgumentParser(description="Evaluate Java syntax datasets.")
    parser.add_argument("--reward", type=str, metavar="CSV_FILE",
                        help="Path to a CSV file to evaluate and output ONLY the normalized reward score [0, 1].")
    
    args = parser.parse_args()
    
    if args.reward:
        if not os.path.exists(args.reward):
            print(f"Error: File not found: {args.reward}", file=sys.stderr)
            sys.exit(1)
        reward = calculate_csv_reward(args.reward)
        print(f"{reward:.4f}")
        sys.exit(0)

    workspace_dir = os.path.join(os.path.dirname(__file__), '..')
    input_folder = os.path.join(workspace_dir, 'data', 'llm_results')
    output_folder = os.path.join(workspace_dir, 'data', 'eval_reports')

    print("Java Syntax Correction Evaluator")
    print("--------------------------------")
    
    selected_file = select_file_interactive(input_folder)
    evaluate_file(selected_file, output_folder)


if __name__ == "__main__":
    main()

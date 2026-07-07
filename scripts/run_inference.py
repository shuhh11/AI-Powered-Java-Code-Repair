#!/usr/bin/env python3

import csv
import sys
import os
import argparse
import time

def call_llm_api(buggy_code: str) -> str:
    # TODO Implement LLM call 
    pass

def main():
    parser = argparse.ArgumentParser(description="Simulate LLM inference on a dataset.")
    parser.add_argument("--input", type=str, default=os.path.join(os.path.dirname(__file__), '..', 'data', 'test.csv'), help="Path to input dataset (e.g., test.csv)")
    parser.add_argument("--output", type=str, default=os.path.join(os.path.dirname(__file__), '..', 'data', 'llm_results', 'mock_inference.csv'), help="Path to save the LLM outputs")
    
    args = parser.parse_args()

    input_path = args.input
    output_path = args.output

    if not os.path.exists(input_path):
        print(f"Error: Input file '{input_path}' not found.")
        sys.exit(1)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    results = []

    print(f"Reading dataset: {input_path}")
    with open(input_path, 'r', encoding='utf-8') as infile:
        reader = csv.DictReader(infile)
        rows = list(reader)
        total = len(rows)

        print(f"Running inference on {total} examples...")
        
        for idx, row in enumerate(rows, 1):
            buggy_function = row['buggy_function']
            ground_truth = row['fixed_function']
            
            # --- MOCK LLM CALL ---
            # TODO: Replace this block with a real `call_llm_api(buggy_function)`
            print(f"  [{idx}/{total}] Prompting LLM...")
            time.sleep(0.05) # simulate delay
            
            # For demonstration, we'll make the mock LLM:
            # - Output the perfect ground truth 70% of the time.
            # - Output the buggy function (fail) 20% of the time.
            # - Output a slightly modified version that compiles but is structurally different 10% of the time.
            import random
            rand_val = random.random()
            
            if rand_val < 0.7:
                ai_output = ground_truth
            elif rand_val < 0.9:
                ai_output = buggy_function
            else:
                # Add an extra empty line or different comment to test exact AST vs compilation
                # (AST ignores whitespace/comments, so this should still be an exact match actually)
                # Let's change a variable name to force an AST mismatch while still compiling.
                # Just replacing 'a' with 'paramA' as a crude hack for the mock.
                ai_output = ground_truth.replace("int a,", "int paramA,")
                ai_output = ai_output.replace(" a ", " paramA ")
            
            # ---------------------

            results.append({
                "ground_truth_function": ground_truth,
                "ai_generated_function": ai_output
            })

    print(f"Saving results to: {output_path}")
    with open(output_path, 'w', newline='', encoding='utf-8') as outfile:
        writer = csv.writer(outfile, quoting=csv.QUOTE_ALL)
        writer.writerow(['ground_truth_function', 'ai_generated_function'])
        for res in results:
            writer.writerow([res['ground_truth_function'], res['ai_generated_function']])

    print("Inference complete!")

if __name__ == "__main__":
    main()

import pandas as pd
import numpy as np
import json


def normalize_field(value, max_val):
    return min(value / max_val, 1.0)

def process_option_data(input_data):
    print(f"Initial records count: {len(input_data)}")
    
    df = pd.DataFrame(input_data).copy()
    
    # Store original indices to maintain order
    df['original_index'] = range(len(df))
    
    # Filter only Iron Condor strategies
    iron_condor_mask = df.get("strategy") == "iron_condor"
    print(f"Number of Iron Condor strategies: {iron_condor_mask.sum()}")
    
    # Drop rows with critical missing values
    required_fields = [
        "max_return_margin", "max_loss", "total_vol", "cpd",
        "stock_iv_pr", "stock_score"
    ]
    missing_fields = df[required_fields].isna().any(axis=1)
    print(f"Number of records with missing fields: {missing_fields.sum()}")
    
    # Create a copy for scoring
    scoring_df = df[iron_condor_mask & ~missing_fields].copy()
    print(f"Number of records to be scored: {len(scoring_df)}")

    if len(scoring_df) > 0:
        # Extract individual stock score components if present
        scoring_df[["fundamental", "growth", "technical"]] = pd.DataFrame(
            scoring_df["stock_score"].tolist(), index=scoring_df.index
        )

        # Normalize and score
        scoring_df["expected_return_score"] = scoring_df["max_return_margin"].apply(lambda x: normalize_field(x, 5.0))
        scoring_df["normalized_max_loss"] = scoring_df["max_loss"].apply(lambda x: normalize_field(x, 1000.0))
        scoring_df["max_loss_score"] = 1 - scoring_df["normalized_max_loss"]
        scoring_df["liquidity_score"] = scoring_df["total_vol"].apply(lambda x: normalize_field(x, 10000.0))
        scoring_df["delta_score"] = 1 - scoring_df["cpd"].apply(lambda x: normalize_field(x, 1.0))
        scoring_df["iv_rank_score"] = scoring_df["stock_iv_pr"].apply(lambda x: normalize_field(x, 100.0))
        scoring_df["normalized_entry_cost"] = scoring_df["max_loss"].apply(lambda x: normalize_field(x, 1000.0))
        scoring_df["entry_cost_score"] = 1 - scoring_df["normalized_entry_cost"]

        # Weighted score calculation
        scoring_df["score"] = (
            0.20 * scoring_df["expected_return_score"] +
            0.10 * scoring_df["max_loss_score"] +
            0.20 * scoring_df["liquidity_score"] +
            0.05 * scoring_df["delta_score"] +
            0.07 * scoring_df["iv_rank_score"] +
            0.05 * scoring_df["entry_cost_score"] + 
            0.10 * scoring_df["fundamental"] / 10.0 +
            0.13 * scoring_df["growth"] / 10.0 +
            0.10 * scoring_df["technical"] / 10.0
        )

        
        # Sort by score first
        scoring_df = scoring_df.sort_values("score", ascending=False)
        scoring_df["score_10_scale"] = scoring_df["score"].apply(lambda x: round(x * 10, 3))

    # Add calculated score back into the original records
    scored_results = []
    for idx, original in enumerate(input_data):
        if original.get("strategy") == "iron_condor":
            # Find the corresponding scored record
            matching_records = scoring_df[scoring_df['original_index'] == idx]
            if not matching_records.empty:
                scored_record = matching_records.iloc[0]
                # Add scoring properties
                original["score"] = scored_record["score"]
                original["score_10_scale"] = scored_record["score_10_scale"]
                
                # Add derived properties
                if "days_to_expiration" in original and len(original["days_to_expiration"]) > 0:
                    if all(x == original["days_to_expiration"][0] for x in original["days_to_expiration"]):
                        original["dte"] = original["days_to_expiration"][0]
                
                if "total_vol" in original:
                    original["liquidity"] = round(scored_record["liquidity_score"] * 100, 2)  # Convert to percentage
            else:
                # Add default values for records that couldn't be scored
                original["score"] = 0
                original["score_10_scale"] = 0
                original["liquidity"] = 0
                
        scored_results.append(original)

    print(f"Final records count: {len(scored_results)}")
    
    # Write the scored results to a JSON file
    with open('data/scored.json', 'w') as f:
        json.dump(scored_results, f, indent=4)

    return scored_results

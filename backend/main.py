from modules.scanner import fetch_strategy_results


def main():
    top_opportunities = fetch_strategy_results("iron_condor")


    print("\nTop Ranked Iron Condor Opportunities:\n")
    for i, opp in enumerate(top_opportunities[:len(top_opportunities)], start=1):
        print(f"{i:<4} | {opp['symbol']:<10} | Score: {opp['score']:<8.2f} | Return: {opp['expected_return_pct']:<8.2%} | Max Loss: ${opp['max_loss']:<10.2f}")

if __name__ == "__main__":
    main()

import pandas as pd

try:
    df = pd.read_csv('data/listings.csv')
    print(f"Total rows: {len(df)}")
    print("Missing values per column:")
    print(df.isnull().sum())
    
    # Check specifically for empty strings if pandas didn't catch them as NaN
    print("\nEmpty strings in Price:")
    print(len(df[df['Price'].astype(str).str.strip() == '']))
    
    print("\n'Na upit' in Price:")
    # Check if 'Na upit' exists (it shouldn't yet if I haven't run the fix)
    print(len(df[df['Price'].astype(str).str.contains('Na upit', case=False, na=False)]))

except Exception as e:
    print(f"Error: {e}")

import pandas as pd
import re
import numpy as np

INPUT_FILE = 'data/listings.csv'
OUTPUT_FILE = 'data/listings_processed.csv'

def clean_price(val):
    if pd.isna(val) or val == '':
        return np.nan
    val_str = str(val).strip()
    if 'Na upit' in val_str or 'Po dogovoru' in val_str:
        return np.nan
    # Remove ' KM' and dots (thousands separator in this locale usually)
    # But wait, 430.000 KM is 430,000. 
    # Python float("430.000") is 430.0 if dot is decimal. 
    # In Bosnia, dot is usually thousands, comma is decimal? Or vice versa on OLX?
    # Listing 3: "430.000 KM" -> 430000. 
    # Listing 17: "325.160 KM" -> 325160.
    # Listing 15: "52.16" (Area) -> 52.16. 
    
    # It seems for Price, dot is thousands.
    # Remove ' KM'
    val_str = val_str.replace(' KM', '').strip()
    # Remove dots
    val_str = val_str.replace('.', '')
    # Replace comma with dot if exists (for decimals)
    val_str = val_str.replace(',', '.')
    
    try:
        return float(val_str)
    except:
        return np.nan

def clean_rooms(val):
    if pd.isna(val): return np.nan
    val = str(val)
    # Extract number from "Trosoban (3)"
    match = re.search(r'\((\d+(\.\d+)?)\)', val)
    if match:
        return float(match.group(1))
    return np.nan

def clean_floor(val):
    if pd.isna(val): return np.nan
    val = str(val).lower()
    if 'prizemlje' in val: return 0
    if 'suteren' in val: return -1
    if 'visoko prizemlje' in val: return 0.5 # or 0
    # Try to find number
    match = re.search(r'\d+', val)
    if match:
        return int(match.group(0))
    return np.nan


def clean_area(x):
    if pd.isna(x): return np.nan
    try:
        # Extract number
        matches = re.findall(r'(\d+[.,]?\d*)', str(x))
        if matches:
            return float(matches[0].replace(',', '.'))
        return np.nan
    except:
        return np.nan

def categorize_location(address):
    if pd.isna(address):
        return 'Sarajevo - Nepoznato'
    
    address = str(address).lower()
    
    # Mapping Dictionary (Neighborhoods/Municipalities)
    # Priority: Specific Neighborhoods -> Municipalities
    mappings = {
        'Ilidža': ['ilidza', 'stup', 'otes', 'butila', 'pejton', 'lužani', 'hrasnica', 'sokolovic', 'butmir', 'vrelo bosne', 'kasindolska', 'kurta schorka', 'bulevar'],
        'Grbavica': ['grbavica', 'kovacici', 'zagrebacka', 'splitska', 'behdžeta mutevelića', 'hasana brkića'],
        'Hrasno': ['hrasno', 'trg heroja', 'azize'],
        'Marijin Dvor': ['marijin dvor', 'marin dvor', 'kralja tvrtka', 'zmaja od bosne', 'alte', 'scc'],
        'Centar': ['centar', 'mejtaš', 'skenderija', 'bjelave', 'breka', 'ciglane', 'koševo', 'jezero', 'sip', 'soukbunar', 'dzidzikovac', 'alipasina', 'titova', 'ferhadija', 'obala', 'radićeva', 'mis irbina', 'branilaca sarajeva', 'vrazova'],
        'Stari Grad': ['stari grad', 'bascarsija', 'bistrik', 'vratnik', 'kovaci', 'saraci', 'logavina', 'medrese', 'sedrenik', 'alifakovac'],
        'Dobrinja': ['dobrinja', 'braće mulića', 'aerodromsko'],
        'Alipašino Polje': ['alipasino', 'alipašino', 'faza'],
        'Otoka': ['otoka', 'bulevar meše', 'mese selimovica'],
        'Čengić Vila': ['cengic vila', 'čengić vila', 'paromlinska', 'džemala bijedića'],
        'Novi Grad Ostalo': ['novi grad', 'mojmilo', 'saraj polje', 'aneks', 'svrakino', 'buća potok', 'briješće', 'boljakov', 'adema buće', 'heroja'],
        'Novo Sarajevo Ostalo': ['novo sarajevo', 'pofalici', 'velešići', 'vilsonovo', 'malta', 'dolac'],
        'Vogošća': ['vogosca', 'semizovac', 'hotonj'],
        'Hadžići': ['hadzici', 'hadžići']
    }
    
    for category, keywords in mappings.items():
        for keyword in keywords:
            if keyword in address:
                return category
                
    return 'Sarajevo - Ostalo'

def process():
    print("Loading data...")
    df = pd.read_csv(INPUT_FILE)
    
    print(f"Original shape: {df.shape}")
    
    # Clean columns
    print("Cleaning Price...")
    df['Price_Clean'] = df['Price'].apply(clean_price)
    
    print("Cleaning Rooms...")
    df['Rooms_Clean'] = df['Rooms'].apply(clean_rooms)
    
    print("Cleaning Area...")
    df['Area_Clean'] = df['Area_m2'].apply(clean_area)
    
    print("Cleaning Floor...")
    df['Floor_Clean'] = df['Floor'].apply(clean_floor)

    print("Categorizing Location...")
    df['Location_Clean'] = df['Address'].apply(categorize_location)
    
    # Filter out missing prices
    df = df.dropna(subset=['Price_Clean'])
    
    print(f"Shape after dropping missing prices: {df.shape}")
    
    # Save
    df.to_csv(OUTPUT_FILE, index=False)
    print("Data processed successfully!")
    print(df.head())
    print(df['Location_Clean'].value_counts())

if __name__ == '__main__':
    process()

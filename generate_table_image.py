import matplotlib.pyplot as plt
import pandas as pd

# Data Validation table
data = [
    ["Price", "250.000 KM", "250000.0", "Removed ' KM', dots, -> float"],
    ["Price", "Po dogovoru", "NaN", "Dropped (Non-numeric)"],
    ["Area", "Stan 74m2", "74.0", "Regex extraction"],
    ["Floor", "Prizemlje", "0", "Mapped 'Prizemlje' -> 0"],
    ["Floor", "Suteren", "-1", "Mapped 'Suteren' -> -1"],
    ["Location", "Stup, Ilidža", "Ilidža", "Keyword 'Ilidža' found"],
    ["Location", "Naselje Bulevar", "Ilidža", "Mapped 'Bulevar' -> 'Ilidža'"],
    ["Location", "Kovačići", "Grbavica", "Mapped 'Kovačići' -> 'Grbavica'"],
    ["Rooms", "Trosoban (3)", "3.0", "Regex extraction inside ()"]
]

columns = ["Feature", "Raw Data (Input)", "Processed (Output)", "Logic Applied"]

fig, ax = plt.subplots(figsize=(10, 4))
ax.axis('tight')
ax.axis('off')

# Create table
table = ax.table(cellText=data, colLabels=columns, loc='center', cellLoc='left')

# Style
table.auto_set_font_size(False)
table.set_fontsize(10)
table.scale(1.2, 1.8)

# Bold headers
for (row, col), cell in table.get_celld().items():
    if row == 0:
        cell.set_text_props(weight='bold', color='white')
        cell.set_facecolor('#4A90E2')
    else:
        # Alternate row colors
        if row % 2 == 0:
            cell.set_facecolor('#F2F2F2')

plt.title("Data Transformation Pipeline", weight='bold', pad=20)
plt.savefig('data_transformation_table.png', bbox_inches='tight', dpi=300)
print("Table saved to data_transformation_table.png")

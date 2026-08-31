import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

def generate_feature_importance():
    # Data specified by user
    # Area: 42%, Location: 28%
    # We add "Other" to complete the 100% (100 - 42 - 28 = 30)
    data = {
        'Feature': ['Area', 'Location', 'Other'],
        'Importance': [42, 28, 30]
    }
    
    df = pd.DataFrame(data)
    
    # Sort just in case, though order in list is usually preserved
    # Usually we want descending order
    df = df.sort_values(by='Importance', ascending=False)
    
    # Plotting
    plt.figure(figsize=(10, 6))
    sns.set_style("whitegrid")
    
    # Create bar plot
    # Using a professional palette
    palette = sns.color_palette("viridis", len(df))
    ax = sns.barplot(x='Feature', y='Importance', data=df, palette=palette)
    
    # Labels and Title
    plt.title('Feature Importance', fontsize=16, pad=20)
    plt.ylabel('Importance (%)', fontsize=12)
    plt.xlabel('Feature', fontsize=12)
    
    # Add percentage labels on top of bars
    for i, p in enumerate(ax.patches):
        height = p.get_height()
        ax.text(p.get_x() + p.get_width()/2., height + 0.5,
                f'{int(height)}%',
                ha="center", fontsize=12, fontweight='bold')
    
    # Adjust y-axis limit to make room for labels
    plt.ylim(0, 50)
    
    # Save
    output_file = 'feature_importance.png'
    plt.tight_layout()
    plt.savefig(output_file, dpi=300)
    print(f"Feature Importance Chart saved to {output_file}")

if __name__ == '__main__':
    generate_feature_importance()

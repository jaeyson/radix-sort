import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

data = pd.read_csv("measurements.txt", sep="\t")
sns.set_theme()
print(data)
sns.relplot(data, x="N", y="time", hue="bits", style="type", kind="line")
plt.xscale('log', base=2)
plt.yscale('log')
plt.show()

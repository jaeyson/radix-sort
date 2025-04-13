import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

data = pd.read_csv("log.bucket", sep="\t")
sns.set_theme()
print(data)
sns.relplot(data, x="bits", y="time", style="type", kind="line")
plt.yscale("log")
plt.show()

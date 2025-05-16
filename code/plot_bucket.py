import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

data = pd.read_csv("log.bucket", sep="\t")
sns.set_theme()
std = data[data["type"] == "std"]
count = data[data["type"] == "count"]
print([x / y for x, y in zip(list(std["time"]), list(count["time"]))])
sns.relplot(data, x="bits", y="time", style="type", kind="line")
plt.yscale("log")
plt.show()

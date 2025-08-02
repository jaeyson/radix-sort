import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

data = pd.read_csv("log.allN", sep="\t")
sns.set_theme()
sns.relplot(data, x="N", y="time", style="algo", kind="line")
plt.loglog()
plt.show()

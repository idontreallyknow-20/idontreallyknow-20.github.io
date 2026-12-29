"""Makes sure nerfchess-stats/index.html loads the Schedule tab. Usage: python3 -I keep_tab.py nerfchess-stats/index.html
Adds one line after dash.js when it's missing, and changes nothing otherwise."""
import sys
LINE = '<script src="../nerfchess-schedule/tab.js"></script>'
DASH = '<script src="dash.js"></script>'
p = sys.argv[1]
s = open(p, encoding="utf-8", newline="").read()
if LINE in s: print("The tab is there"); sys.exit()
if s.count(DASH) != 1: sys.exit("Can't find where dash.js is loaded, so the Schedule tab was not added")
open(p, "w", encoding="utf-8", newline="").write(s.replace(DASH, DASH + "\n" + LINE)); print("Put the tab back")

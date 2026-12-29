"""Freshens the NerfChess numbers between the hourly runs. Public counts only, no sign-in, no AI. Usage: python3 -I tick.py data.json
Reads the 15 newest Shorts and 10 newest TikToks and adds what they gained to the page's data. A number never goes down here, and anything that can't be read is left alone.
New videos, Instagram, older videos and everything else come with the hourly run, which rebuilds the whole file."""
import datetime as D, json, re, subprocess, sys, time, xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo
TZ = ZoneInfo("America/Toronto"); CH = "UCvOXquFZ5c53toCF4VpAQQQ"
def get(u):
    r = subprocess.run(["curl", "-sfL", "-m", "30", "-A", "stats-check/1.0", u], capture_output=True); return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else ""
def youtube():
    ns = {"a": "http://www.w3.org/2005/Atom", "y": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}; o, likes = {}, {}
    try: root = ET.fromstring(get(f"https://www.youtube.com/feeds/videos.xml?channel_id={CH}"))
    except ET.ParseError: return o, likes
    for e in root.findall("a:entry", ns):
        i = e.find("y:videoId", ns).text; s = e.find(".//m:statistics", ns); r = e.find(".//m:starRating", ns)
        if s is not None: o[i] = int(s.get("views"))
        if r is not None: likes[i] = int(r.get("count"))
    return o, likes
def tiktok():
    p = get("https://www.tiktok.com/embed/@nerfchess"); f = re.search(r'"followerCount":(\d+)', p)
    return {i: int(n) for i, n in re.findall(r'"id":"(\d{15,})"(?:(?!"id":").)*?"playCount":(\d+)', p, re.S)}, int(f.group(1)) if f else None
def apply(d, now, yt, likes, tt, foll):
    F = d["F"]; got = {"yt": yt, "tt": tt}; built = d.setdefault("built", max(F["ts"]["yt"], F["ts"]["tt"])); up = {}; add = {"yt": 0, "tt": 0}
    def put(line, t, n):  # one freshened point after the last full count
        if line and line[-1][0] > built: line.pop()
        line.append([t, n])
    for v in d["videos"]:
        for a in got:
            x = v.get(a); k = None if not x else v["id"] if a == "yt" else x["id"]; n = got[a].get(k)
            if a == "yt" and v.get("noyt") or n is None: continue
            if a == "yt" and k in likes and x.get("likes"): x["likes"] = {**x["likes"], "v": max(likes[k], x["likes"]["v"])}
            g = n - x["views"]["v"]
            if g <= 0: continue
            x["views"] = {"v": n, "old": None}; x.pop("min", None); v["total"] += g; add[a] += g; up.setdefault(v["id"], {"yt": 0, "tt": 0})[a] = g
            if v["g"].get(a) is not None: v["g"][a] += g
            if a in v["h"]: put(v["h"][a], now, n)
    for a in got:
        if not got[a]: continue
        F[a + "sum"] += add[a]; F["today"][a] += add[a]; d["day"][a] += add[a]; d["since"][a] += add[a]
        if "week" in d and a in d["week"]: d["week"][a] += add[a]
        put(d["line"][a], now, F[a + "sum"]); F["ts"][a] = now; F["read"][a] = D.datetime.fromtimestamp(now, TZ).strftime("%b %-d, %-I:%M %p")
    F["total"] = F["ytsum"] + F["ttsum"] + F["igsum"]
    for u in F["up"]: g = up.get(u[0], {"yt": 0, "tt": 0}); u[1] += g["yt"]; u[2] += g["tt"]
    F["up"].sort(key=lambda z: -z[1] - z[2])
    day = D.datetime.fromtimestamp(now, TZ).strftime("%b %-d")
    if d["days"][-1][0] != day: d["days"][-1][4] = 0; d["days"].append([day, 0, 0, 0, 1])
    d["days"][-1][1] += add["yt"]; d["days"][-1][2] += add["tt"]
    if foll is not None: d["fans"]["tt"] = foll
    return add
def check(d):
    F, V = d["F"], d["videos"]; s = {"yt": sum(v["yt"]["views"]["v"] for v in V if not v.get("noyt")), "tt": sum(v["tt"]["views"]["v"] for v in V if v.get("tt")), "ig": sum(v["ig"]["views"] for v in V if v.get("ig"))}
    assert s == {a: F[a + "sum"] for a in s} and sum(s.values()) == F["total"] == sum(v["total"] for v in V), (s, F["total"])
if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p)); check(d); (yt, likes), (tt, foll) = youtube(), tiktok()
    print("read", len(yt), "Shorts,", len(tt), "TikToks")
    if not yt and not tt: sys.exit(3)
    print("added", apply(d, round(time.time()), yt, likes, tt, foll), "total", d["F"]["total"]); check(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))

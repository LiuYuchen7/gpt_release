"""Local task store and command line interface. Python 3.9+, standard library."""
import argparse
import os
import csv
import datetime as dt
import json
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get('TASKDESK_DATA_DIR') or (Path.home()/'.taskdesk-dsh'/'data')).resolve()
DB = DATA / "tasks.sqlite3"
FIELDS = ("title", "owner", "status", "follow", "due", "step", "source")
HEAD = ("任务", "负责人", "状态", "下次跟进", "截止日期", "下一步或进展", "来源", "编号")
STATES = ("待整理", "进行中", "等反馈", "已完成", "已取消")
CLOSED = STATES[-2:]
VIEWS = {"today": "今日跟进", "inbox": "待整理", "waiting": "等反馈", "missing": "缺跟进时间",
         "open": "全部未结", "closed": "已归档", "all": "全部记录"}
def clock():
    return dt.datetime.now().replace(second=0, microsecond=0)
def stamp(t):
    return t.strftime("%Y-%m-%d %H:%M")

def quick_fields(text, now=None):
    """Recognize only an unambiguous prefix. Keep all other text verbatim."""
    raw=text.strip()
    m=re.fullmatch(r"(?:[@＠](\S+)\s+)?(今天|明天|后天)\s*(\d{1,2})[:：](\d{2})\s+(.+)",raw)
    if not m:
        return {"title":raw,"source":"随手记"}
    owner,day,hour,minute,title=m.groups()
    base=(now or clock())+dt.timedelta(days={"今天":0,"明天":1,"后天":2}[day])
    if int(hour)>23 or int(minute)>59:
        raise ValueError("请检查时间，使用 00:00 至 23:59。")
    when=base.replace(hour=int(hour),minute=int(minute))
    return {"title":title,"owner":owner or "自己","status":"等反馈" if owner and owner!="自己" else "进行中",
            "follow":stamp(when),"source":"随手记"}

def connect(path=None):
    path = Path(path or DB)
    path.parent.mkdir(exist_ok=True, parents=True)
    con = sqlite3.connect(path, timeout=6)
    con.row_factory = sqlite3.Row
    con.executescript("""
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, owner TEXT,
        status TEXT, follow TEXT, due TEXT, step TEXT, source TEXT,
        created TEXT, updated TEXT, rev INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
        seq INTEGER PRIMARY KEY, task INTEGER, snapshot TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS events_by_id ON events (task);
    CREATE TABLE IF NOT EXISTS reviewed (
        key TEXT PRIMARY KEY, result INTEGER NOT NULL, decided TEXT NOT NULL
    );
    """)
    return con

def check(values):
    t = {k: str(values[k]).strip() for k in FIELDS}
    if not t["title"]:
        raise ValueError("请填写任务内容")
    if t["status"] not in STATES:
        raise ValueError("状态可选 " + "、".join(STATES))
    for k in FIELDS:
        if "\x00" in t[k] or len(t[k]) > (4000 if k in ("title","step") else 180):
            raise ValueError(HEAD[FIELDS.index(k)] + "内容过长或含无效字符")
    if t["follow"]:
        f = t["follow"].replace("T", " ")
        try:
            if len(f) <= 10 and " " not in f:
                f += " 09:00"
            t["follow"] = stamp(dt.datetime.strptime(f, "%Y-%m-%d %H:%M"))
        except ValueError:
            raise ValueError("下次跟进请填 年-月-日 时:分，例如 2027-01-08 14:30")
    if t["due"]:
        try:
            t["due"] = dt.datetime.strptime(t["due"], "%Y-%m-%d").date().isoformat()
        except ValueError:
            raise ValueError("截止日期请填 年-月-日，例如 2027-01-12")
    return t

def get(con, tid):
    row = con.execute("SELECT * FROM tasks WHERE id=?", (tid,)).fetchone()
    if row is None:
        raise ValueError(f"找不到任务 #{tid}")
    return dict(row)

def save(con, changes, tid=None, rev=None, proposal=None):
    if not changes or set(changes) - set(FIELDS):
        raise ValueError("请指定要修改的字段")
    when=stamp(clock())
    with con:
        con.execute("BEGIN IMMEDIATE")
        if proposal and con.execute("SELECT 1 FROM reviewed WHERE key=?",(proposal,)).fetchone():
            raise ValueError("这条候选已经处理，请刷新。")
        if tid is not None:
            old=get(con, tid)
            if rev != old["rev"]:
                raise ValueError("任务已被修改。请重新查询后再编辑，以免覆盖新进展。")
        else:
            old=dict.fromkeys(FIELDS, "")
            old["status"]="待整理"
        t=check({**old, **changes})
        if tid is None:
            dupe=con.execute("SELECT id FROM tasks WHERE lower(title)=lower(?) AND owner=? AND status NOT IN (?,?)",
                             (t["title"], t["owner"], *CLOSED)).fetchone()
            if dupe:
                raise ValueError(f"同名任务仍在跟进，请更新 #{dupe[0]}，或在名称里加上项目或批次。")
            cur=con.execute("INSERT INTO tasks(title,owner,status,follow,due,step,source,created,updated,rev) VALUES (?,?,?,?,?,?,?,?,?,1)",
                            (*t.values(),when,when))
            tid=cur.lastrowid
        else:
            con.execute("UPDATE tasks SET title=?,owner=?,status=?,follow=?,due=?,step=?,source=?,updated=?,rev=rev+1 WHERE id=?",
                        (*t.values(),when,tid))
        result=get(con,tid)
        con.execute("INSERT INTO events(task,snapshot) VALUES (?,?)",(tid,json.dumps(result,ensure_ascii=False)))
        if proposal:
            con.execute("INSERT INTO reviewed VALUES (?,?,?)",(proposal,tid,when))
    return result

def history(con, tid):
    get(con,tid)
    return [json.loads(row[0]) for row in con.execute("SELECT snapshot FROM events WHERE task=? ORDER BY seq DESC",(tid,))]

def mark(t, now):
    day=now.date().isoformat()
    d, f, s=t["due"], t["follow"], t["status"]
    if s in CLOSED: return s
    if d and d < day: return "已逾期"
    if d == day: return "今天截止"
    if f and f[:10] <= day: return "今日催办" if s=="等反馈" else "今日跟进"
    if s=="待整理": return "待整理"
    if not f: return "补跟进时间"
    if d and f[:10]>d: return "跟进晚于截止"
    if s=="等反馈" and not t["owner"]: return "补负责人"
    return "已安排"

def select(rows, scope="open", q="", now=None):
    now=now or clock()
    out=[]
    for t in rows:
        s=t["status"]
        closed=s in CLOSED
        label=mark(t,now)
        if scope=="closed" and not closed: continue
        if scope not in ("all","closed") and closed: continue
        if scope=="today" and label=="已安排": continue
        if scope=="missing" and t["follow"]: continue
        if scope=="waiting" and s!="等反馈": continue
        if scope=="inbox" and s!="待整理": continue
        haystack=" ".join([*(t[k] for k in FIELDS), str(t["id"]),label]).casefold()
        if not all(word in haystack for word in q.casefold().split()): continue
        out.append({**t,"action":label})
    order=["已逾期","今天截止","今日催办","今日跟进","跟进晚于截止","补负责人","补跟进时间","待整理","已安排","已完成","已取消"]
    out.sort(key=lambda x:(order.index(x["action"]), x["follow"] or "9999", x["due"] or "9999", -x["id"]))
    if scope=="closed": out.sort(key=lambda x:x["updated"],reverse=True)
    return out

def records(con, include_closed=True):
    sql="SELECT * FROM tasks"
    if not include_closed:
        return [dict(r) for r in con.execute(sql+" WHERE status NOT IN (?,?)",CLOSED)]
    return [dict(r) for r in con.execute(sql)]

def alerts(rows, now, seen):
    """Return a combined reminder. Keys are per day, not per polling cycle."""
    day=now.date().isoformat()
    results={}
    for t in select(rows, "open", now=now):
        if t["follow"] and t["follow"]<=stamp(now):
            key=(day,t["id"],"f",t["follow"])
            if key not in seen:
                results[t["id"]]=t
                seen.add(key)
        if t["due"] and t["due"]<=day and now.hour>=9:
            key=(day,t["id"],"d",t["due"])
            if key not in seen:
                results[t["id"]]=t
                seen.add(key)
    if now.weekday()<5 and now.strftime("%H:%M")>="17:30" and (day,"review") not in seen:
        seen.add((day,"review"))
        for t in select(rows,"today",now=now):
            results[t["id"]]=t
    return list(results.values())

def safe_cell(val):
    v=re.sub(r"[\x00-\x1f]+"," ",str(val)).strip()
    if v.startswith(("=", "+", "-", "@", "＝", "＋", "－", "＠")):
        return "'"+v
    return v

def excel_rows(rows):
    return [[safe_cell(t[k]) for k in FIELDS]+[str(t["id"])] for t in rows]

def csv_out(path, rows):
    with open(path,"w",encoding="utf-8-sig",newline="") as f:
        w=csv.writer(f)
        w.writerow(HEAD)
        w.writerows(excel_rows(rows))

def main():
    p=argparse.ArgumentParser(description="任务清单。日期用 YYYY-MM-DD，跟进可加 HH:MM。")
    sub=p.add_subparsers(dest="op",required=True)
    sub.add_parser("now")
    listing=sub.add_parser("list")
    listing.add_argument("--view",default="open",choices=VIEWS)
    listing.add_argument("--search",default="")
    for cmd in ("get","history","add","set"):
        a=sub.add_parser(cmd)
        if cmd!="add": a.add_argument("id",type=int)
        if cmd=="set": a.add_argument("--rev",type=int,required=True)
        if cmd in ("add","set"):
            for k in FIELDS:
                a.add_argument("--"+k,required=(cmd=="add" and k=="title"),
                               choices=STATES if k=="status" else None)
    a=p.parse_args()
    now=clock()
    if a.op=="now":
        print(stamp(now),"周"+"一二三四五六日"[now.weekday()])
        return
    con=connect()
    try:
        if a.op=="list": result=select(records(con,a.view in ("all","closed")),a.view,a.search)
        elif a.op=="get": result=get(con,a.id)
        elif a.op=="history": result=history(con,a.id)
        else:
            delta={k:v for k,v in vars(a).items() if k in FIELDS and v is not None}
            result=save(con,delta,getattr(a,"id",None),getattr(a,"rev",None))
        print(json.dumps(result,ensure_ascii=False))
    finally:
        con.close()

if __name__=="__main__":
    if hasattr(sys.stdout,"reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    try:
        main()
    except (ValueError, OSError, sqlite3.Error) as err:
        print(str(err),file=sys.stderr)
        sys.exit(2)

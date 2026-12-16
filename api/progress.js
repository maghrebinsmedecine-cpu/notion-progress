const TOKEN = process.env.NOTION_TOKEN;
const PAGE_ID = process.env.NOTION_PAGE_ID;

async function count(blockId) {
  let done = 0, total = 0, cursor;
  do {
    const url = `https://api.notion.com/v1/blocks/${blockId}/children?page_size=100` +
      (cursor ? `&start_cursor=${cursor}` : "");
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${TOKEN}`, "Notion-Version": "2022-06-28" },
    });
    if (data.object === "error") throw new Error(data.code + " : " + data.message);
    for (const b of data.results || []) {
      if (b.type === "to_do") {
        total++;
        if (b.to_do.checked) done++;
      }
      if (b.has_children) {
        const sub = await count(b.id);
        done += sub.done;
        total += sub.total;
      }
    }
    cursor = data.has_more ? data.next_cursor : null;
  } while (cursor);
  return { done, total };
}

export default async function handler(req, res) {
  let result;
  try { result = await count(PAGE_ID); }
  catch (e) { return res.status(200).send("Erreur : " + e.message + " | longueur ID : " + (PAGE_ID || "").length + " | token présent : " + !!TOKEN); }
  const { done, total } = result;
  const pct = total ? Math.round((done / total) * 100) : 0;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!doctype html><html><head><meta charset="utf-8">
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<style>body{margin:0;font-family:sans-serif;text-align:center}
.c{position:relative;width:220px;margin:12px auto}
.p{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:700}</style>
</head><body>
<div class="c"><canvas id="c"></canvas><div class="p">${pct}%</div></div>
<div>${done} / ${total} cases cochées</div>
<script>
new Chart(document.getElementById("c"),{type:"doughnut",
data:{labels:["Fait","Restant"],datasets:[{data:[${done},${total - done}],
backgroundColor:["#2eaadc","#e3e2e0"],borderWidth:0}]},
options:{cutout:"75%",plugins:{legend:{display:false}}}});
</script></body></html>`);
}

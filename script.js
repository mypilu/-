const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const domainInput = document.getElementById("domainInput");
const logEl = document.getElementById("log");
const packet = document.getElementById("packet");
const serverIpEl = document.getElementById("serverIp");
const nodeEls = {
  client: document.querySelector('[data-node="client"]'),
  router: document.querySelector('[data-node="router"]'),
  dns: document.querySelector('[data-node="dns"]'),
  server: document.querySelector('[data-node="server"]')
};

const dnsTable = {
  "example.com": "93.184.216.34",
  "openai.com": "104.18.33.45",
  "github.com": "140.82.112.4",
  "baidu.com": "110.242.68.66"
};

let busy = false;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function log(message) {
  const li = document.createElement("li");
  li.textContent = message;
  logEl.appendChild(li);
  li.scrollIntoView({ block: "nearest" });
}

function highlight(name) {
  Object.values(nodeEls).forEach((n) => n.classList.remove("active"));
  if (nodeEls[name]) {
    nodeEls[name].classList.add("active");
  }
}

async function movePacket(from, to, color = "#ff5f56") {
  const points = {
    client: [130, 180],
    router: [360, 180],
    dns: [680, 120],
    server: [680, 240]
  };

  const [x1, y1] = points[from];
  const [x2, y2] = points[to];
  const duration = 800;
  const frameTime = 16;
  const frames = Math.ceil(duration / frameTime);

  packet.setAttribute("fill", color);
  packet.setAttribute("visibility", "visible");

  for (let i = 0; i <= frames; i += 1) {
    const t = i / frames;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    packet.setAttribute("cx", String(x));
    packet.setAttribute("cy", String(y));
    await sleep(frameTime);
  }
}

async function runSimulation() {
  if (busy) return;
  busy = true;
  startBtn.disabled = true;
  logEl.innerHTML = "";

  const domain = domainInput.value.trim().toLowerCase() || "example.com";
  const ip = dnsTable[domain] || "203.0.113.12";
  serverIpEl.textContent = ip;

  highlight("client");
  log(`1) 应用层：浏览器准备访问域名 ${domain}`);
  await sleep(500);

  highlight("client");
  log("2) 数据链路层：客户端先发起 ARP，查询网关 MAC 地址");
  await movePacket("client", "router", "#ff9f43");
  log("   网关返回 ARP 响应，客户端获取下一跳 MAC");
  await movePacket("router", "client", "#ff9f43");

  highlight("router");
  log("3) 网络层：客户端将 DNS 查询包发往路由器");
  await movePacket("client", "router", "#8e7dff");
  highlight("dns");
  await movePacket("router", "dns", "#8e7dff");
  log(`   DNS 返回解析结果：${domain} -> ${ip}`);
  await movePacket("dns", "router", "#8e7dff");
  await movePacket("router", "client", "#8e7dff");

  highlight("client");
  log("4) 传输层：客户端向服务器发起 TCP 三次握手 (SYN)");
  await movePacket("client", "router", "#35c7ff");
  highlight("server");
  await movePacket("router", "server", "#35c7ff");
  log("   服务器响应 SYN-ACK");
  await movePacket("server", "router", "#35c7ff");
  await movePacket("router", "client", "#35c7ff");
  log("   客户端发送 ACK，连接建立");
  await movePacket("client", "router", "#35c7ff");
  await movePacket("router", "server", "#35c7ff");

  highlight("client");
  log("5) 应用层：客户端发送 HTTP 请求");
  await movePacket("client", "router", "#40c98a");
  highlight("server");
  await movePacket("router", "server", "#40c98a");
  log("   服务器返回 HTTP 响应数据");
  await movePacket("server", "router", "#40c98a");
  await movePacket("router", "client", "#40c98a");

  highlight("client");
  packet.setAttribute("visibility", "hidden");
  log("6) 浏览器渲染完成：一次完整访问流程结束。可修改域名后再次模拟。 ✅");

  startBtn.disabled = false;
  busy = false;
}

startBtn.addEventListener("click", runSimulation);

resetBtn.addEventListener("click", () => {
  if (busy) return;
  logEl.innerHTML = "";
  packet.setAttribute("visibility", "hidden");
  Object.values(nodeEls).forEach((n) => n.classList.remove("active"));
  serverIpEl.textContent = "93.184.216.34";
});

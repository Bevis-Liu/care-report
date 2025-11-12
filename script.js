// Set today date/time
(function presetNow(){
  const d = new Date();
  const dateEl = document.getElementById('reportDate');
  const timeEl = document.getElementById('reportTime');
  if (dateEl && !dateEl.value) dateEl.valueAsDate = new Date();
  if (timeEl && !timeEl.value) {
    const hh = String(d.getHours()).padStart(2,'0');
    const mm = String(d.getMinutes()).padStart(2,'0');
    timeEl.value = `${hh}:${mm}`;
  }
})();

// Toggle webhook url input
const submitMode = document.getElementById('submitMode');
const webhookWrap = document.getElementById('webhookWrap');
submitMode.addEventListener('change', ()=>{
  webhookWrap.classList.toggle('hidden', submitMode.value !== 'webhook');
});

// Submit handler
const form = document.getElementById('careForm');
const resultEl = document.getElementById('result');
const previewCard = document.getElementById('previewCard');

form.addEventListener('submit', async (e)=>{
  e.preventDefault();

  const data = Object.fromEntries(new FormData(form).entries());

  // Attachments
  const files = document.getElementById('evidence').files;
  const attachments = [];
  for (const f of files) {
    const base64 = await fileToBase64(f);
    attachments.push({ name: f.name, type: f.type, content: base64 });
  }

  const payload = {
    meta: {
      version: '1.1',
      generatedAt: new Date().toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    },
    data,
    attachments: submitMode.value === 'webhook' ? attachments : undefined
  };

  if (submitMode.value === 'download') {
    downloadJSON(payload);
    showResult('JSON telah diunduh.');
  } else if (submitMode.value === 'print') {
    window.print();
    showResult('Kotak cetak telah dibuka. Simpan sebagai PDF.');
  } else if (submitMode.value === 'webhook') {
    const url = document.getElementById('webhookUrl').value.trim();
    if (!url) { alert('Silakan isi URL endpoint terlebih dahulu.'); return; }
    try {
      const res = await fetch(url, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)});
      const text = await res.text();
      showResult('Terkirim. Respons server:\n' + text);
    } catch (err) {
      showResult('Gagal kirim: ' + err.message);
    }
  }
});

function showResult(msg){
  previewCard.hidden = false; resultEl.textContent = msg;
}

function downloadJSON(obj){
  const blob = new Blob([JSON.stringify(obj, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  a.download = `laporan_perawatan_${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  a.click(); URL.revokeObjectURL(a.href);
}

function fileToBase64(file){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = ()=> resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject; reader.readAsDataURL(file);
  });
}

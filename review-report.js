const CATEGORIES=[['citizen','公民參與'],['environment','友善環境'],['composite','複合利用']];
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const numberText=value=>Number.isInteger(value)?String(value):value.toFixed(1);
const scoreValue=value=>value!==''&&value!=null&&Number.isFinite(Number(value))?Number(value):null;
const orderedCategories=caseRecord=>CATEGORIES.map(([id,name],index)=>({id,name,index,weight:Number(caseRecord[id])||0})).sort((a,b)=>b.weight-a.weight||a.index-b.index);
const rankLabel=['一','二','三'];

export function createReviewReportHtml({caseRecord,reviewerName,assessment,criteria}){
  const ordered=orderedCategories(caseRecord),scores=assessment?.scores||{},comments=assessment?.comments||{};
  const total=ordered.reduce((sum,cat)=>sum+criteria.filter(item=>item.categoryId===cat.id).reduce((part,item)=>{const score=scoreValue(scores[item.itemId]);return part+(score===null?0:cat.weight/5*score/100)},0),0);
  const complete=criteria.length===15&&criteria.every(item=>scoreValue(scores[item.itemId])!==null);
  const date=assessment?.updatedAt?new Date(assessment.updatedAt).toLocaleDateString('zh-TW'):new Date().toLocaleDateString('zh-TW');
  const rows=ordered.map((cat,order)=>{
    const items=criteria.filter(item=>item.categoryId===cat.id),cap=cat.weight/5;
    return items.map((item,index)=>{
      const score=scoreValue(scores[item.itemId]),actual=score===null?'':(cap*score/100).toFixed(2);
      const label=index===0?`<td class="group" rowspan="${items.length}">${escapeHtml(cat.name).split('').join('<br>')}<br>評<br>比<br>次<br>序<br>：<br><strong class="rank">${rankLabel[order]}</strong></td>`:'';
      return `<tr>${label}<td class="item">${index+1}. ${escapeHtml(item.itemName)}</td><td class="description">${escapeHtml(item.description)}</td><td class="number">${numberText(cap)}</td><td class="number">${actual}</td></tr>`;
    }).join('');
  }).join('');
  const commentSections=ordered.map((cat,index)=>`<table class="opinion"><tr><th class="opinion-title">獎勵項目${rankLabel[index]}、${escapeHtml(cat.name)}</th></tr><tr><td class="opinion-body" height="110">${escapeHtml(comments[cat.id]??'')}</td></tr></table>`).join('');
  const title=`${caseRecord.no||''} ${caseRecord.name||''} ${reviewerName||''} 評分表`;
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    @page{size:A4 portrait;margin:14mm 13mm}*{box-sizing:border-box}body,table,th,td,p,h1,div,span{font-family:"DFKai-SB","標楷體","BiauKai","TW-Kai","KaiTi",serif;mso-fareast-font-family:"DFKai-SB"}body{color:#111;font-size:10pt;line-height:1.3;margin:0}h1{font-size:14pt;margin:0 0 5mm;font-weight:700}.meta{margin:0 0 3mm;font-size:9pt}.score-table{width:100%;border-collapse:collapse;table-layout:fixed}.score-table th,.score-table td{border:1px solid #333;padding:2.5mm 1.5mm;vertical-align:middle;word-break:break-word}.score-table thead th{background:#ddd;text-align:center}.score-table .group{width:4%;text-align:center;padding:1mm;font-size:9pt}.score-table .item{width:24%}.score-table .description{width:52%}.score-table .number{width:10%;text-align:center}.score-table .total-label{text-align:center;font-weight:700}.score-table .total-value{text-align:center;font-weight:700;font-size:12pt}.page-break{page-break-before:always}.opinion{border-collapse:collapse;width:100%;margin-bottom:3mm;table-layout:fixed}.opinion-title{background:#ddd;border:1px solid #333;padding:2mm 2.5mm;font-weight:700;text-align:left}.opinion-body{height:30mm;border:1px solid #333;padding:2mm 2.5mm;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}.guidance{font-size:8.5pt;line-height:1.35;margin-top:3mm}.signature{display:flex;justify-content:space-between;margin-top:15mm;font-size:10pt}@media screen{body{max-width:210mm;margin:15px auto;padding:14mm 13mm;background:white;box-shadow:0 0 12px #bbb}.page-break{margin-top:18mm;border-top:1px dashed #bbb;padding-top:10mm}}@media print{.page-break{border:0}}
  </style></head><body><h1>附件三之二：委員評比項目及得分</h1><p class="meta">${escapeHtml(caseRecord.no||'')}　${escapeHtml(caseRecord.organization||'')}　${escapeHtml(caseRecord.name||'')}　審查委員：${escapeHtml(reviewerName)}</p><table class="score-table"><thead><tr><th class="group"></th><th class="item">子項</th><th class="description">評估內容（各子項配分不得低於 1 分）</th><th class="number">子項實際得分上限（分）</th><th class="number">整體得分（分）</th></tr></thead><tbody>${rows}<tr><td class="total-label" colspan="4">本案總計（分）</td><td class="total-value">${complete?total.toFixed(1):'未完成'}</td></tr></tbody></table><p style="page-break-before:always;break-before:page;margin:0;font-size:1pt;line-height:1pt">&nbsp;</p><h1>附件三之三：委員總評書面意見</h1><p class="meta">${escapeHtml(caseRecord.no||'')}　${escapeHtml(caseRecord.name||'')}　審查委員：${escapeHtml(reviewerName)}</p>${commentSections}<div class="guidance">※ 撰寫說明：請分別說明公民參與的地方溝通與共識、友善環境的生態保育與環境影響，以及複合利用的整合效益。</div><div class="signature"><span>審查委員：____________（請以正楷簽章）</span><span>評分日期：${escapeHtml(date)}</span></div></body></html>`;
}

export function downloadReviewDoc(filename,html){const blob=new Blob(['\ufeff',html],{type:'application/msword;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
export function printReviewPdf(html){const tab=window.open('','_blank');if(!tab)throw new Error('請允許此網站開啟列印視窗');tab.document.open();tab.document.write(html);tab.document.close();tab.setTimeout(()=>{tab.focus();tab.print()},250)}

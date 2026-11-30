const CATEGORIES=[['citizen','公民參與'],['environment','友善環境'],['composite','複合利用']];
// Fixed wording from the attached Word template; scoring IDs still come from the active project.
const TEMPLATE_RUBRIC={
  citizen:[
    ['1.公民參與組成','具與有在地居民、社區團體、非營利組織或學校等多元角色參與案場規劃、開發或營運等。'],
    ['2.回饋機制','收益回饋機制具有造福地方或附加效益。'],
    ['3.社會溝通','具有辦理相關說明會，以提升在地居民對於開發與設置案場的熟悉度。'],
    ['4.在地交流','蒐集在地居民相關意見與適度調整與回應。'],
    ['5.共識促進及其他事項','具社區協商機制並建立爭議處理措施，加速共識目標達成，或其他與公民參與相關之事項']
  ],
  environment:[
    ['1. 專業背景人員','具生態背景人員參與，協助蒐集調查生態資料或評估生態衝擊等作業規劃。'],
    ['2. 資訊公開','具揭露工程計畫或案場調查之生態資訊。'],
    ['3. 環境盤點','針對開發場域進行當地環境盤點調查及分析(如當地動、植物生態、地景特徵等)。'],
    ['4. 盤點分析策略','針對前項場域盤點分析，提出於各階段，對自然生態及環境影響最小所採取之相關措施。'],
    ['5. 環境綠化及其他事項','於案場規劃中具改善環境或周邊綠化之設計，或其他有助於提升環境友善性之事項。']
  ],
  composite:[
    ['1. 資源有效利用','有效利用自然資源，提升地方或案場之附加效益(如結合灌溉、漁業養殖及工業用水等)。'],
    ['2. 案場景觀優化','提升案場周邊景觀或在地特色(如燈光造景、融合在地文化之地景設置或裝置藝術等)。'],
    ['3. 地方活化效益','具案場周遭複合活化效益(如案場導覽或解說牌設置、納入地方觀光行程特色等)。'],
    ['4. 多元綠能','具結合其他再生能源發電設備(如太陽光電、儲能等)。'],
    ['5. 災防應急及其他事項','具發電與防災功能整合，強化地方能源自主與設施韌性（如設置緊急用電供給等）。']
  ]
};
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const numberText=value=>Number.isInteger(value)?String(value):value.toFixed(1);
const scoreValue=value=>value!==''&&value!=null&&Number.isFinite(Number(value))?Math.max(0,Math.min(100,Number(value))):null;
const orderedCategories=caseRecord=>CATEGORIES.map(([id,name],index)=>({id,name,index,weight:Number(caseRecord[id])||0})).sort((a,b)=>b.weight-a.weight||a.index-b.index);
const rankLabel=['一','二','三'];

export function createReviewReportHtml({caseRecord,reviewerName,assessment,criteria}){
  const ordered=CATEGORIES.map(([id,name],index)=>({id,name,index,weight:Number(caseRecord[id])||0}));
  const ranks=Object.fromEntries(orderedCategories(caseRecord).map((cat,index)=>[cat.id,rankLabel[index]]));
  const scores=assessment?.scores||{},comments=assessment?.comments||{};
  const total=ordered.reduce((sum,cat)=>sum+criteria.filter(item=>item.categoryId===cat.id).reduce((part,item)=>{const score=scoreValue(scores[item.itemId]);return part+(score===null?0:cat.weight/5*score/100)},0),0);
  const complete=criteria.length===15&&criteria.every(item=>scoreValue(scores[item.itemId])!==null);
  const savedDate=assessment?.updatedAt?new Date(assessment.updatedAt):new Date();
  const date=Number.isNaN(savedDate.getTime())?new Date():savedDate;
  const dateParts=Object.fromEntries(new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date).map(part=>[part.type,part.value]));
  const dateText=`${dateParts.year}年${dateParts.month}月${dateParts.day}日`;
  const rows=ordered.map(cat=>{
    const items=criteria.filter(item=>item.categoryId===cat.id),cap=cat.weight/5;
    if(items.length!==5)throw new Error(`${cat.name}必須有五個子項，才能套用評分表範本`);
    return items.map((item,index)=>{
      const score=scoreValue(scores[item.itemId]),actual=score===null?'':(cap*score/100).toFixed(1);
      const [itemText,description]=TEMPLATE_RUBRIC[cat.id][index];
      const label=index===0?`<td class="group" rowspan="${items.length}">${escapeHtml(cat.name).split('').join('<br>')}<br>評<br>比<br>次<br>序<br>：<br><strong class="rank">${ranks[cat.id]}</strong></td>`:'';
      return `<tr>${label}<td class="item">${escapeHtml(itemText)}</td><td class="description">${escapeHtml(description)}</td><td class="number">${numberText(cap)}</td><td class="number">${actual}</td></tr>`;
    }).join('');
  }).join('');
  const commentSections=ordered.map(cat=>`<tr><th class="opinion-title">獎勵項目${ranks[cat.id]}、${escapeHtml(cat.name)}</th></tr><tr><td class="opinion-body">${escapeHtml(comments[cat.id]??'')}</td></tr>`).join('');
  const title=`${caseRecord.no||''} ${caseRecord.name||''} ${reviewerName||''} 評分表`;
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    @page{size:A4 portrait;margin:16mm 24mm 12mm 29mm}*{box-sizing:border-box}body,table,th,td,p,h1,div,span{font-family:"DFKai-SB","標楷體","BiauKai","TW-Kai","KaiTi",serif;mso-fareast-font-family:"DFKai-SB"}body{color:#111;font-size:11pt;line-height:1.15;margin:0}h1{font-size:12pt;margin:0 0 2mm;font-weight:700}.first-page{padding-top:10mm}.score-table{width:100%;border-collapse:collapse;table-layout:fixed}.score-table th,.score-table td{border:1px solid #333;padding:1.65mm .8mm;vertical-align:middle;word-break:break-word}.score-table thead th{background:#ddd;text-align:center;font-weight:400}.score-table .group{width:3.5%;text-align:center;padding:.5mm;font-size:9pt;background:#ddd}.score-table .item{width:25.5%}.score-table .description{width:52%}.score-table .cap{width:9.5%}.score-table .actual{width:9.5%}.score-table .cap-head{background:#fff;color:#d00000}.score-table .number{text-align:center;font-size:9pt;white-space:nowrap;padding:.5mm .2mm}.score-table .total-label,.score-table .total-value{text-align:center;font-size:10pt;background:#fff}.page-break{page-break-before:always;break-before:page;margin:0;font-size:1pt;line-height:1pt}.second-title{padding-top:23mm}.opinion{border-collapse:collapse;width:calc(100% - 8mm);margin-left:4mm;table-layout:fixed}.opinion-title{background:#ddd;border:1px solid #333;padding:1mm 1.5mm;font-weight:400;text-align:left;height:7mm}.opinion-body{height:28mm;border:1px solid #333;padding:1.5mm;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}.guidance{font-size:9pt;line-height:1.15;margin-top:3mm}.guidance p{margin:0}.guidance ol{margin:0 0 0 5mm;padding:0}.signature{margin-top:20mm;font-size:10pt}.signature p{margin:0 0 8mm}.signature p:first-child{display:flex;justify-content:space-between}@media screen{body{max-width:210mm;margin:15px auto;padding:16mm 22mm 12mm 27mm;background:white;box-shadow:0 0 12px #bbb}.first-page{padding-top:10mm}.page-break{margin-top:18mm;border-top:1px dashed #bbb;padding-top:10mm}}@media print{.page-break{border:0}}
  </style></head><body><section class="first-page"><h1>附件三之二：委員評比項目及得分(須以檢附之證明資料進行評比)</h1><table class="score-table"><colgroup><col class="group"><col class="item"><col class="description"><col class="cap"><col class="actual"></colgroup><thead><tr><th></th><th>子項</th><th>評估內容<br>(各子項配分分配不得低於 1 分)</th><th class="cap-head">子項實際得分上限(分)</th><th>整體得分(分)</th></tr></thead><tbody>${rows}<tr><td class="total-label" colspan="5">本案總計(分)</td></tr><tr><td class="total-value" colspan="5">${complete?total.toFixed(1):'未完成'}</td></tr></tbody></table></section><p class="page-break">&nbsp;</p><h1 class="second-title">附件三之三：委員總評書面意見</h1><table class="opinion">${commentSections}</table><div class="guidance"><p>※撰寫說明:</p><ol><li>公民參與面：說明案場是否具備充分的地方溝通與共識建立機制，包括社區協作、民眾回饋機制、教育宣導及資訊揭露透明度，並評估其是否能作為推廣示範之典範。</li><li>友善環境面：檢視案場在施工與運轉階段所採取的生態保育、河川景觀維護、水質管理及其他環境、生態保護措施等，評估其環境影響最小化成效及長期維運之永續性。</li><li>複合利用面：評估案場是否能兼顧能源生產與其他用途（如灌溉、水資源調度、觀光教育或地方經濟發展、災防系統），並說明其整合性效益及擴散推動潛力。</li></ol></div><div class="signature"><p>審查委員：<span>(請以正楷簽章)</span></p><p>評分日期：${dateText}</p></div></body></html>`;
}

export function downloadReviewDoc(filename,html){const blob=new Blob(['\ufeff',html],{type:'application/msword;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
export function printReviewPdf(html){const tab=window.open('','_blank');if(!tab)throw new Error('請允許此網站開啟列印視窗');tab.document.open();tab.document.write(html);tab.document.close();tab.setTimeout(()=>{tab.focus();tab.print()},250)}

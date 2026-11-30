import {REVIEW_TEMPLATE_BASE64} from './review-template-data.js';
import './jszip.min.js';

const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const XML='http://www.w3.org/XML/1998/namespace';
const MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const CATEGORIES=[
  {id:'citizen',name:'公民參與',firstRow:1},
  {id:'environment',name:'友善環境',firstRow:6},
  {id:'composite',name:'複合利用',firstRow:11}
];
const RANKS=['一','二','三'];

function children(node,name){return Array.from(node?.children||[]).filter(child=>child.namespaceURI===W&&child.localName===name)}
function descendants(node,name){return Array.from(node?.getElementsByTagNameNS(W,name)||[])}
function templateBytes(){const bytes=atob(REVIEW_TEMPLATE_BASE64),result=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)result[i]=bytes.charCodeAt(i);return result}
function scoreValue(value){if(value===''||value==null)return null;const number=Number(value);return Number.isFinite(number)?Math.max(0,Math.min(100,number)):null}
function scoreText(value){return Number(value).toFixed(2)}
function capText(value){return Number.isInteger(value)?String(value):Number(value).toFixed(1)}
function safeDate(value){const date=value?new Date(value):new Date();return Number.isNaN(date.getTime())?new Date():date}
function dateParts(value){return Object.fromEntries(new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(safeDate(value)).map(part=>[part.type,part.value]))}

// Keep the source paragraph and run properties, including the template's Kai font.
function setParagraphText(paragraph,value,fallbackRun){
  if(!paragraph)throw new Error('評分表範本缺少預期的段落');
  const document=paragraph.ownerDocument;
  const existingRun=descendants(paragraph,'r')[0]||fallbackRun;
  const runProperties=existingRun&&children(existingRun,'rPr')[0]?.cloneNode(true);
  for(const child of Array.from(paragraph.childNodes)){
    if(child.nodeType!==1||child.namespaceURI!==W||child.localName!=='pPr')paragraph.removeChild(child);
  }
  const lines=String(value??'').replace(/\r\n?/g,'\n').split('\n');
  if(lines.length===1&&lines[0]==='')return;
  const run=document.createElementNS(W,'w:r');
  if(runProperties)run.appendChild(runProperties);
  lines.forEach((line,index)=>{
    if(index)run.appendChild(document.createElementNS(W,'w:br'));
    const text=document.createElementNS(W,'w:t');
    if(/^\s|\s$/.test(line))text.setAttributeNS(XML,'xml:space','preserve');
    text.textContent=line;
    run.appendChild(text);
  });
  paragraph.appendChild(run);
}

function setCellText(cell,value){
  if(!cell)throw new Error('評分表範本缺少預期的儲存格');
  const paragraphs=children(cell,'p');
  if(!paragraphs.length)throw new Error('評分表範本儲存格缺少段落');
  setParagraphText(paragraphs[0],value);
  for(const paragraph of paragraphs.slice(1))setParagraphText(paragraph,'');
}

function tableRows(table){return children(table,'tr')}
function rowCells(row){return children(row,'tc')}
function rankByCategory(caseRecord){
  const ranked=CATEGORIES.map((category,index)=>({id:category.id,index,weight:Number(caseRecord?.[category.id])||0})).sort((a,b)=>b.weight-a.weight||a.index-b.index);
  return Object.fromEntries(ranked.map((category,index)=>[category.id,RANKS[index]]));
}

function fillDocument(document,{caseRecord,reviewerName,assessment,criteria}){
  if(!caseRecord||!Array.isArray(criteria))throw new Error('缺少案件或評分項目資料');
  const body=descendants(document,'body')[0],tables=children(body,'tbl');
  if(tables.length<2)throw new Error('評分表範本格式不符：找不到兩個表格');
  const scoreRows=tableRows(tables[0]),opinionRows=tableRows(tables[1]);
  if(scoreRows.length!==18||opinionRows.length!==6)throw new Error('評分表範本格式不符：表格列數已變更');
  const scores=assessment?.scores||{},comments=assessment?.comments||{};
  const ranks=rankByCategory(caseRecord);
  let total=0,completed=0;
  CATEGORIES.forEach((category,index)=>{
    const items=criteria.filter(item=>item.categoryId===category.id);
    if(items.length!==5)throw new Error(`${category.name}必須有五個子項，才能套用評分表範本`);
    const cap=(Number(caseRecord[category.id])||0)/5;
    const groupCell=rowCells(scoreRows[category.firstRow])[0];
    const paragraphs=children(groupCell,'p');
    if(paragraphs.length<3)throw new Error('評分表範本格式不符：評比次序段落已變更');
    setParagraphText(paragraphs[2],ranks[category.id],descendants(paragraphs[1],'r')[0]);
    items.forEach((item,subindex)=>{
      const cells=rowCells(scoreRows[category.firstRow+subindex]);
      const offset=1;
      const score=scoreValue(scores[item.itemId]);
      setCellText(cells[offset],`${subindex+1}. ${item.itemName||''}`);
      setCellText(cells[offset+1],item.description||'');
      setCellText(cells[offset+2],capText(cap));
      setCellText(cells[offset+3],score===null?'':scoreText(cap*score/100));
      if(score!==null){completed++;total+=cap*score/100}
    });
    const titleCell=rowCells(opinionRows[index*2])[0];
    const opinionCell=rowCells(opinionRows[index*2+1])[0];
    setCellText(titleCell,`獎勵項目${ranks[category.id]}、${category.name}`);
    setCellText(opinionCell,comments[category.id]??'');
  });
  setCellText(rowCells(scoreRows[17])[0],completed===15?(Math.round((total+Number.EPSILON)*10)/10).toFixed(1):'未完成');
  const bodyParagraphs=children(body,'p');
  const paragraphText=paragraph=>descendants(paragraph,'t').map(text=>text.textContent||'').join('');
  const signature=bodyParagraphs.find(paragraph=>paragraphText(paragraph).includes('審查委員：'));
  const date=bodyParagraphs.find(paragraph=>paragraphText(paragraph).includes('評分日期：'));
  // Only replace text inside the original runs; the template's tabs and signature prompt remain in place.
  if(signature){
    const colon=descendants(signature,'t').find(text=>text.textContent==='：');
    if(colon)colon.textContent=`：${reviewerName||''}`;
  }
  if(date){
    const parts=dateParts(assessment?.updatedAt),texts=descendants(date,'t');
    const year=texts.find(text=>text.textContent==='年'),month=texts.find(text=>text.textContent==='月'),day=texts.find(text=>text.textContent==='日');
    if(year)year.textContent=`${parts.year}年`;
    if(month)month.textContent=`${parts.month}月`;
    if(day)day.textContent=`${parts.day}日`;
  }
}

export async function createTemplateDocxBlob(report){
  const JSZip=globalThis.JSZip;
  if(!JSZip)throw new Error('無法載入 DOCX 範本處理元件');
  const zip=await JSZip.loadAsync(templateBytes());
  const source=zip.file('word/document.xml');
  if(!source)throw new Error('評分表範本缺少 Word 內容');
  const parser=new DOMParser(),document=parser.parseFromString(await source.async('string'),'application/xml');
  if(document.getElementsByTagName('parsererror').length)throw new Error('無法讀取評分表範本');
  fillDocument(document,report);
  zip.file('word/document.xml',new XMLSerializer().serializeToString(document),{createFolders:false});
  const bytes=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
  return new Blob([bytes],{type:MIME});
}

export async function downloadTemplateDocx(filename,report){
  const blob=await createTemplateDocxBlob(report),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;
  link.download=/\.docx$/i.test(filename)?filename:`${filename}.docx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}

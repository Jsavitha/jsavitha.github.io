function parseCSV(text){
 text=text.replace(/^\uFEFF/,'')
 let rows=[],row=[],v='',quoted=false,closed=false
 function field(){row.push(v);v='';closed=false;if(row.length>50)throw Error('Please use at most 50 columns.')}
 function line(){field();rows.push(row);row=[];if(rows.length>5001)throw Error('Please use at most 5,000 data rows.')}
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(quoted){
   if(ch!=='"')v+=ch
   else if(text[i+1]==='"'){v+='"';i++}
   else {quoted=false;closed=true}
  }else if(ch===',')field()
  else if(ch==='\n'||ch==='\r'){line();if(ch==='\r'&&text[i+1]==='\n')i++}
  else if(!closed&&!v&&ch==='"')quoted=true
  else if(closed||ch==='"')throw Error('Check quotation marks in record '+(rows.length+1)+'.')
  else v+=ch
 }
 if(quoted)throw Error('A quoted field is missing its closing quote.')
 if(row.length||v||closed)line()
 if(rows.length<2||rows[0].some(x=>!x.trim()))throw Error('Include column names and at least one row of data.')
 return rows.map((r,i)=>{
  if(r.length===1&&r[0]==='')return Array(rows[0].length).fill('')
  if(r.length!==rows[0].length)throw Error('Record '+(i+1)+' has a different number of columns. Check commas and quotes.')
  return r
 })
}
function clean(rows,trim,dupe,blank){
 let seen=new Set(),removed=new Set(),result=[],spaces=0,duplicates=0,empty=0,missing=0
 rows.slice(1).forEach((row,i)=>{
  const values=row.map(x=>trim?x.trim():x),key=JSON.stringify(values)
  if(blank&&values.every(x=>!x.trim())){empty++;removed.add(i);return}
  if(dupe&&seen.has(key)){duplicates++;removed.add(i);return}
  seen.add(key)
  values.forEach((x,j)=>{if(x!==row[j])spaces++;if(!x.trim())missing++})
  result.push({values,row})
 })
 return {result,removed,spaces,duplicates,empty,missing}
}
function csvOut(rows){
 return rows.map(r=>r.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n')
}
const $=id=>document.getElementById(id)
const sample='Order ID,Product,City,Units\n1001, Notebook ,Chennai,3\n1002,Pen set,Mumbai ,2\n1002,Pen set,Mumbai,2\n,,,\n1003,Folder,,4\n1004,Notebook, Pune,1\n1005,Desk lamp,Chennai,2\n1005,Desk lamp,Chennai,2'
let data,after=true,serial=0,exportRows
function draw(){
 if(!data)return
 const {result,removed,spaces,duplicates,empty,missing}=clean(data,$('trim').checked,$('dupe').checked,$('blank').checked)
 exportRows=[data[0],...result.map(r=>r.values)]
 $('before').setAttribute('aria-pressed',!after);$('after').setAttribute('aria-pressed',after)
 $('counts').textContent=(data.length-1)+' rows before · '+result.length+' after'
 const table=document.querySelector('#demo table');table.replaceChildren()
 const view=after?result:data.slice(1).map(row=>({row,values:row}))
 function render(values,row,i){
  const tr=table.insertRow()
  values.forEach((x,j)=>{
   const cell=document.createElement(i<0?'th':'td')
   if(i>=0){
    if(!x.trim()||(!after&&(removed.has(i)||x.trim()!==x)))cell.className='warn'
    else if(x!==row[j])cell.className='fixed'
   }
   cell.textContent=x.trim()?x:'Missing';tr.append(cell)
  })
 }
 render(data[0],null,-1)
 view.slice(0,50).forEach(({values,row},i)=>render(values,row,i))
 $('report').textContent='Duplicates removed: '+duplicates+' · Empty rows removed: '+empty+' · Cells trimmed: '+spaces+' · Missing cells left: '+missing+(view.length>50?' · Preview limited to 50 rows.':'')
 $('note').textContent=''
}
function loadCSV(rows,name){data=rows;after=true;$('filename').textContent=name;$('error').textContent='';$('output').hidden=false;draw()}
$('reset').onclick=()=>{serial++;$('pick').value='';for(const id of ['trim','dupe','blank'])$(id).checked=true;loadCSV(parseCSV(sample),'Sample orders')}
$('pick').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 const token=++serial
 $('output').hidden=true;data=null;exportRows=null;$('filename').textContent=file.name;$('error').textContent=''
 try{
  if(file.size>1000000||!file.name.toLowerCase().endsWith('.csv'))throw Error('Choose a CSV file of 1 MB or less.')
  const bytes=await file.arrayBuffer();if(token!==serial)return
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  if(raw.includes('\0'))throw Error('Use a plain UTF-8 CSV.')
  loadCSV(parseCSV(raw),file.name)
 }catch(err){if(token===serial)$('error').textContent=err instanceof TypeError?'Save the file as UTF-8 CSV and try again.':err.message}
}
for(const id of ['trim','dupe','blank'])$(id).onchange=()=>{after=true;draw()}
for(const id of ['before','after'])$(id).onclick=()=>{after=id==='after';draw()}
$('download').onclick=()=>{
 if(!exportRows)return
 const safe=exportRows.map(r=>r.map(x=>/^\s*[=+@\-]/.test(x)&&!/^[-+]\d+(\.\d+)?$/.test(x)?"'"+x:x))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csvOut(safe)],{type:'text/csv;charset=utf-8'}));a.download='cleaned.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 $('note').textContent=safe.some((r,i)=>r.some((x,j)=>x!==exportRows[i][j]))?'Formula-like cells were prefixed with an apostrophe for spreadsheet safety.':'Cleaned CSV prepared.'
}
$('reset').click()

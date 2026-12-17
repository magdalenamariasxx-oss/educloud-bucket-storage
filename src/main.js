import { createClient } from '@supabase/supabase-js';
import './style.css';

const app = document.querySelector('#app');
const env = import.meta.env;
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;
const supabase = (url && key) ? createClient(url, key) : null;
const defaultBuckets = [
  ['bucket-akademik','Akademik'],['bucket-dosen','Dosen'],['bucket-materi','Materi'],
  ['bucket-administrasi','Administrasi'],['bucket-arsip','Arsip']
];
let selectedBucket = '';
let allFiles = [];

app.innerHTML = `
<header><div class="brand">☁️ EduCloud</div><span>Bucket Storage UAS Cloud Computing</span></header>
<main>
<section class="hero"><div><p class="eyebrow">CLOUD FILE MANAGEMENT</p><h1>Simpan, susun, dan temukan file dengan mudah.</h1><p>Kelola file berdasarkan bucket dan folder dalam satu tempat.</p></div></section>
<div id="notice" class="notice"></div>
<section class="toolbar"><input id="search" placeholder="Cari nama file..." aria-label="Cari file"><button id="refresh">Muat ulang</button></section>
<section class="layout">
<aside class="panel"><div class="panel-head"><h2>5 Bucket</h2><button id="addBucket" class="secondary">+ Bucket</button></div><div id="buckets" class="bucket-list"></div></aside>
<div class="panel content"><div class="panel-head"><div><h2 id="bucketTitle">Pilih bucket</h2><p id="bucketHint">Pilih bucket untuk melihat folder dan file.</p></div><div class="actions"><button id="addFolder" class="secondary">+ Folder</button><label class="upload">↑ Upload file<input id="fileInput" type="file" multiple hidden></label></div></div>
<div id="folders" class="folders"></div><div class="table-wrap"><table><thead><tr><th>Nama file</th><th>Folder</th><th>Ukuran</th><th>Aksi</th></tr></thead><tbody id="fileRows"><tr><td colspan="4" class="empty">Belum ada file.</td></tr></tbody></table></div>
</div></section>
<p class="foot">EduCloud · UAS Cloud Computing · Penyimpanan berbasis cloud</p>
</main>`;

const $ = id => document.getElementById(id);
function note(msg, error=false){ $('notice').textContent=msg; $('notice').className='notice '+(error?'error':''); }
function ready(){ if(!supabase){ note('Hubungkan Supabase terlebih dahulu: isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di Vercel.',true); return false;} return true; }
function size(n){return n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(1)} MB`;}
async function loadBuckets(){
  const box=$('buckets');
  if(!ready()){box.innerHTML=defaultBuckets.map(([id,name])=>`<button class="bucket" data-id="${id}">${name}<small>Perlu koneksi database</small></button>`).join('');return;}
  const {data,error}=await supabase.from('buckets').select('*').order('name');
  if(error){note(error.message,true);return;}
  box.innerHTML=(data||[]).map(b=>`<button class="bucket ${selectedBucket===b.id?'active':''}" data-id="${b.id}">${esc(b.name)}<small>${esc(b.id)}</small></button>`).join('');
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>selectBucket(b.dataset.id));
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function selectBucket(id){
 selectedBucket=id; const {data}=await supabase.from('buckets').select('*').eq('id',id).single();
 $('bucketTitle').textContent=data?.name||'Bucket'; $('bucketHint').textContent=id;
 await loadBuckets(); await loadFolders(); await loadFiles();
}
async function loadFolders(){
 const {data,error}=await supabase.from('folders').select('*').eq('bucket_id',selectedBucket).order('name');
 if(error){note(error.message,true);return;}
 $('folders').innerHTML=(data||[]).map(f=>`<button class="folder ${window.currentFolder===f.id?'active':''}" data-id="${f.id}">📁 ${esc(f.name)}</button>`).join('');
 $('folders').querySelectorAll('button').forEach(b=>b.onclick=()=>{window.currentFolder=b.dataset.id;loadFolders();loadFiles();});
}
async function loadFiles(){
 const {data,error}=await supabase.from('files').select('*').eq('bucket_id',selectedBucket).order('created_at',{ascending:false});
 if(error){note(error.message,true);return;} allFiles=data||[]; renderFiles();
}
function renderFiles(){
 const q=$('search').value.toLowerCase();
 const rows=allFiles.filter(f=>f.name.toLowerCase().includes(q));
 $('fileRows').innerHTML=rows.length?rows.map(f=>`<tr><td>📄 ${esc(f.name)}</td><td>${esc(f.folder_name||'-')}</td><td>${size(f.size||0)}</td><td><button class="link" data-download="${f.id}">Unduh</button> <button class="link danger" data-delete="${f.id}">Hapus</button></td></tr>`).join(''):'<tr><td colspan="4" class="empty">Tidak ada file yang cocok.</td></tr>';
 $('fileRows').querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>downloadFile(b.dataset.download));
 $('fileRows').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteFile(b.dataset.delete));
}
async function downloadFile(id){
 const f=allFiles.find(x=>x.id===id); if(!f)return;
 const {data,error}=await supabase.storage.from('educloud-files').createSignedUrl(f.storage_path,60);
 if(error){note(error.message,true);return;} window.open(data.signedUrl,'_blank','noopener');
}
async function deleteFile(id){
 if(!confirm('Hapus file ini?'))return;
 const f=allFiles.find(x=>x.id===id); if(!f)return;
 const {error}=await supabase.storage.from('educloud-files').remove([f.storage_path]);
 if(error){note(error.message,true);return;}
 await supabase.from('files').delete().eq('id',id); note('File berhasil dihapus.'); loadFiles();
}
$('addBucket').onclick=async()=>{
 if(!ready())return; const name=prompt('Nama bucket baru:'); if(!name?.trim())return;
 const id='bucket-'+name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const {error}=await supabase.from('buckets').insert({id,name:name.trim()});
 if(error){note(error.message,true);return;} note('Bucket ditambahkan.');loadBuckets();
};
$('addFolder').onclick=async()=>{
 if(!ready()||!selectedBucket){note('Pilih bucket terlebih dahulu.',true);return;}
 const name=prompt('Nama folder:');if(!name?.trim())return;
 const {error}=await supabase.from('folders').insert({bucket_id:selectedBucket,name:name.trim()});
 if(error){note(error.message,true);return;} note('Folder ditambahkan.');loadFolders();
};
$('fileInput').onchange=async e=>{
 if(!ready()||!selectedBucket){note('Pilih bucket terlebih dahulu.',true);e.target.value='';return;}
 const files=[...e.target.files]; if(!files.length)return;
 for(const file of files){
   if(file.size>4*1024*1024){note(`${file.name} lebih dari 4 MB. Pilih file lebih kecil.`,true);continue;}
   const path=`${selectedBucket}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
   const {error}=await supabase.storage.from('educloud-files').upload(path,file,{upsert:false});
   if(error){note(error.message,true);continue;}
   const folderId=window.currentFolder||null;
   const folderName=folderId?($('folders').querySelector(`[data-id="${folderId}"]`)?.textContent.replace('📁 ','')||''):'';
   const {error:dbError}=await supabase.from('files').insert({bucket_id:selectedBucket,folder_id:folderId,folder_name:folderName,name:file.name,size:file.size,storage_path:path});
   if(dbError){note(dbError.message,true);continue;}
 }
 e.target.value='';note('Proses upload selesai.');loadFiles();
};
$('search').oninput=renderFiles;
$('refresh').onclick=()=>{loadBuckets();if(selectedBucket){loadFolders();loadFiles();}};
loadBuckets();

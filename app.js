/* Supabase-backed OrangeStories CMS. Business data is never persisted in localStorage. */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cfg=window.ORANGE_CMS_CONFIG||{};
const supabaseReady=!!(window.supabase&&cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY);
const db=supabaseReady?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
let session=null,profile=null,page='dashboard',P=[],C=[],S={};const roles=['Admin','Editor','Author','Viewer'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>DOMPurify.sanitize(s||'',{USE_PROFILES:{html:true}});
const can=(...r)=>!!profile&&r.includes(profile.role);
function toast(s){let t=$('#toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800)}
function err(e){console.error(e);toast(e?.message||'Có lỗi. Kiểm tra RLS và Console.')}
window.addEventListener('error',e=>{console.error('OrangeStories runtime error',e.error||e.message);const m=$('#authMessage');if(m&&!session)m.textContent='Không tải được chức năng đăng nhập. Hãy tải lại trang hoặc mở Console để xem lỗi.'});
window.addEventListener('unhandledrejection',e=>{console.error('OrangeStories async error',e.reason)});
function loginView(m=''){profile=null;$('#app').classList.add('hidden');$('#login').classList.remove('hidden');if(m)$('#authMessage').textContent=m}
async function getProfile(){const {data,error}=await db.from('profiles').select('id,display_name,role').eq('id',session.user.id).single();if(error)throw error;profile=data;if(!roles.includes(profile.role))throw Error('Tài khoản chưa được cấp role hợp lệ trong profiles')}
function appView(){ $('#login').classList.add('hidden');$('#app').classList.remove('hidden');$('#userBadge').textContent=session.user.email;$('#roleLabel').textContent='ROLE: '+profile.role;$$('#nav button').forEach(b=>b.classList.toggle('hidden',(b.dataset.page==='users'||b.dataset.page==='ads')&&!can('Admin')));go('dashboard')}
async function handleLogin(){if(!db){loginView('Không tải được kết nối Supabase. Hãy tải lại trang hoặc kiểm tra kết nối mạng.');return}const email=$('#username').value.trim(),password=$('#password').value,button=$('#loginBtn');if(!email||!password){toast('Nhập email và mật khẩu');return}button.disabled=true;button.textContent='Đang đăng nhập…';try{const {data,error}=await db.auth.signInWithPassword({email,password});if(error)throw error;session=data.session;await getProfile();appView()}catch(e){loginView('Đăng nhập thất bại: '+(e?.message||'Không xác định'));console.error('Supabase sign-in failed',e)}finally{button.disabled=false;button.textContent='Đăng nhập'}}
async function handleForgotPassword(){if(!db){toast('Không tải được kết nối Supabase. Hãy tải lại trang.');return}const email=$('#username').value.trim(),button=$('#forgotBtn');if(!email){toast('Nhập email trước');$('#username').focus();return}button.disabled=true;button.textContent='Đang gửi…';try{const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;toast('Nếu email tồn tại, hướng dẫn khôi phục đã được gửi.')}catch(e){err(e)}finally{button.disabled=false;button.textContent='Quên mật khẩu?'}}
$('#loginBtn').addEventListener('click',handleLogin);
$('#forgotBtn').addEventListener('click',handleForgotPassword);
$('#password').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();handleLogin()}});
$('#logout').onclick=async()=>{const {error}=await db.auth.signOut();if(error)err(error);session=null;loginView('Đã đăng xuất')};
if(db)db.auth.onAuthStateChange((_ev,s)=>{session=s;if(!s){profile=null;loginView()}else{setTimeout(async()=>{if(session?.user?.id!==s.user.id)return;try{await getProfile();appView()}catch(e){loginView(e.message)}},0)}});
$('#nav').onclick=e=>{let b=e.target.closest('[data-page]');if(!b||b.classList.contains('hidden'))return;if($('#modalBox').classList.contains('post-editor-modal')){closePostEditorForNavigation()}else if(!$('#modal').classList.contains('hidden')){closeModal()}go(b.dataset.page)};$('#themeBtn').onclick=()=>document.body.classList.toggle('light');
$('#modalClose').onclick=closeModal;$('#modal').onclick=e=>{if(e.target.id==='modal')closeModal()};function openModal(){$('#modal').classList.remove('hidden')}function closeModal(){$('#modal').classList.add('hidden')}
const names={dashboard:'Bảng điều khiển',posts:'Bài viết',categories:'Danh mục',media:'Thư viện phương tiện',users:'Người dùng & vai trò',settings:'Cài đặt chung',ads:'Quản lý quảng cáo',permissions:'Phân quyền tài khoản',tokens:'API Tokens',cache:'Xóa cache',password:'Đổi mật khẩu'};
function go(p){page=p;$$('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===p));$('#crumb').textContent=names[p];render()}
async function render(){try{if(page==='dashboard')await dashboard();else if(page==='posts')await posts();else if(page==='categories')await categories();else if(page==='media')await media();else if(page==='users')await users();else if(page==='settings')await settings();else if(page==='ads')await ads();else if(page==='permissions')await permissions();else if(page==='tokens')await tokens();else if(page==='cache')await cachePage();else password()}catch(e){err(e)}}
function permissions(){if(!can('Admin'))throw Error('Chỉ Admin được xem ma trận quyền');const rows=[['Bảng điều khiển','Có','Có','Có','Có'],['Xem bài đã xuất bản','Có','Có','Có','Có'],['Tạo bài nháp','Có','Có','Có','Không'],['Sửa bài người khác','Có','Có','Không','Không'],['Xuất bản bài','Có','Có','Không','Không'],['Xóa bài','Có','Có','Không','Không'],['Quản lý danh mục','Có','Có','Không','Không'],['Tải/xóa media','Có','Có','Không','Không'],['Quản lý người dùng và role','Có','Không','Không','Không'],['Cài đặt hệ thống','Có','Không','Không','Không']];$('#content').innerHTML='<h1>Phân quyền tài khoản</h1><p class="sub">Quyền thực tế được kiểm soát ở Supabase RLS; bảng dưới đây là mô tả giao diện.</p><div class="table-wrap"><table><thead><tr><th>CHỨC NĂNG</th><th>ADMIN</th><th>EDITOR</th><th>AUTHOR</th><th>VIEWER</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(i?'<span class="pill">'+v+'</span>':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function tokens(){$('#content').innerHTML='<h1>API Tokens</h1><div class="form-card" style="max-width:900px"><p>Không lưu API token thô trong trình duyệt hoặc localStorage. Chức năng cấp, thu hồi và chỉ hiển thị token một lần cần Edge Function phía máy chủ cùng bảng lưu hash.</p><p class="hint">Chức năng này được giữ an toàn và chưa bật cho tới khi bổ sung dịch vụ quản lý token phía máy chủ.</p></div>'}
function cachePage(){$('#content').innerHTML='<h1>Xóa cache</h1><div class="form-card" style="max-width:700px"><p>Xóa bộ nhớ đệm giao diện của trình duyệt. Không xóa bài viết, ảnh hoặc dữ liệu Supabase.</p><button class="primary" onclick="clearUiCache()">Xóa cache giao diện</button></div>'}
function clearUiCache(){try{sessionStorage.clear();toast('Đã xóa cache phiên. Trang sẽ tải lại.');setTimeout(()=>location.reload(),700)}catch(e){err(e)}}
async function dashboard(){
 const [{data:summary,error:summaryError},{data:top,error:topError},{data:recent,error:recentError}]=await Promise.all([
  db.rpc('cms_dashboard_summary'),
  db.from('posts').select('id,title,slug,views').eq('status','published').order('views',{ascending:false}).limit(8),
  db.from('posts').select('published_at').eq('status','published').gte('published_at',new Date(Date.now()-13*86400000).toISOString())
 ]);
 if(summaryError)throw summaryError;if(topError)throw topError;if(recentError)throw recentError;
 const m=Array.isArray(summary)?summary[0]||{}:summary||{};
 const published=Number(m.published_posts||0),active=Number(m.total_posts||0);
 const postViews=Number(m.total_post_views||0),chapterViews=Number(m.total_chapter_views||0);
 const avg=Number(m.avg_views_per_published_post||0),scheduled=Number(m.scheduled_posts||0);
 const from=new Date();from.setDate(from.getDate()-13);from.setHours(0,0,0,0);
 const daily=Array.from({length:14},(_,i)=>{const d=new Date(from);d.setDate(from.getDate()+i);return {label:d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'}),count:0}});
 (recent||[]).forEach(x=>{if(!x.published_at)return;const dt=new Date(x.published_at);dt.setHours(0,0,0,0);const i=Math.round((dt-from)/86400000);if(i>=0&&i<14)daily[i].count++});
 const max=Math.max(1,...daily.map(x=>x.count));
 const bars=daily.map(x=>'<div class="dash-bar-col" title="'+x.label+': '+x.count+' bài xuất bản"><div class="dash-bar" style="height:'+Math.max(3,x.count/max*100)+'%"></div><small>'+x.label+'</small></div>').join('');
 $('#content').innerHTML='<div class="row between"><div><h1>Dashboard OrangeStories</h1><p class="sub">Tổng quan dữ liệu · truy vấn tổng hợp trực tiếp từ Supabase</p></div><span class="pill success">● Supabase kết nối</span></div><div class="grid stats">'+[
  ['TỔNG BÀI VIẾT',active],['ĐANG XUẤT BẢN',published],['TỔNG LƯỢT XEM TRUYỆN',postViews.toLocaleString('vi-VN')],['LƯỢT XEM CHƯƠNG',chapterViews.toLocaleString('vi-VN')],['TRUNG BÌNH VIEW / BÀI',avg.toLocaleString('vi-VN')],['BÀI HẸN LỊCH',scheduled]
 ].map(x=>'<div class="stat"><small>'+x[0]+'</small><strong>'+x[1]+'</strong><div class="trend">● Dữ liệu thực</div></div>').join('')+'</div><div class="dashboard-grid"><section class="panel"><h3>Post Views Overview</h3><div class="dash-kpis"><div><small>PUBLISHED POSTS</small><strong>'+published.toLocaleString('vi-VN')+'</strong></div><div><small>TOTAL POST VIEWS</small><strong>'+postViews.toLocaleString('vi-VN')+'</strong></div><div><small>AVERAGE VIEWS / POST</small><strong>'+avg.toLocaleString('vi-VN')+'</strong></div></div><p class="hint">Tổng hợp tại database, không tải toàn bộ chương về trình duyệt.</p></section><section class="panel"><div class="row between"><div><h3>Bài viết xuất bản theo ngày</h3><p class="hint">14 ngày gần nhất · theo ngày xuất bản</p></div><button class="outline smallbtn" onclick="go(\'posts\')">Xem bài viết</button></div><div class="dash-chart">'+bars+'</div></section></div><section class="panel"><div class="row between"><h3>Top Viewed Posts</h3><button class="outline smallbtn" onclick="go(\'posts\')">Quản lý nội dung</button></div><div class="top-post-list">'+((top||[]).length?top.map((x,i)=>'<div class="top-post"><span class="top-rank">'+(i+1)+'</span><div class="top-post-info"><b>'+esc(x.title)+'</b><small>/'+esc(x.slug)+'</small><div class="top-track"><i style="width:'+Math.max(2,(Number(x.views)||0)/(Number(top[0]?.views)||1)*100)+'%"></i></div></div><strong>'+Number(x.views||0).toLocaleString('vi-VN')+'</strong></div>').join(''):'<p class="hint">Chưa có dữ liệu.</p>')+'</div></section><section class="panel"><h3>Phiên đăng nhập</h3><p>'+esc(session.user.email)+' · Vai trò: <b>'+esc(profile.role)+'</b></p></section>';
}
async function loadP(){let {data,error}=await db.from('posts').select('*').order('created_at',{ascending:false});if(error)throw error;P=data||[]}
async function loadC(){let {data,error}=await db.from('categories').select('*').order('name');if(error)throw error;C=data||[]}
function canEditPost(p){return can('Admin','Editor')||(can('Author')&&p.created_by===session.user.id&&p.status==='draft')}
let postMode='active',editing=null,lang='EN',autoSaveTimer=null,slugManuallyEdited=false,postPage=0;const postPageSize=25;
function makeShareSlug(slug){if(slug.length<=180)return slug;let h=2166136261;for(let i=0;i<slug.length;i++){h^=slug.charCodeAt(i);h=Math.imul(h,16777619)}return slug.slice(0,160)+'-'+(h>>>0).toString(36)}
async function getVerifiedShareEntry(p){
 if(!p||p.status!=='published'||!p.slug)throw new Error('Truyện chưa được xuất bản hoặc chưa có slug');
 const base=(cfg.READER_SITE_URL||'https://orange030901.github.io/WebOrangeStories/').replace(/\/$/,'');
 const manifestUrl=base+'/s/share-manifest.json?check='+Date.now();
 const response=await fetch(manifestUrl,{cache:'no-store',headers:{'cache-control':'no-cache'}});
 if(!response.ok)throw new Error('Web chưa đồng bộ danh sách chia sẻ (HTTP '+response.status+'). Hãy chờ Web cập nhật rồi thử lại.');
 const manifest=await response.json();
 const routeSlug=makeShareSlug(p.slug);
 const expectedShare=base+'/s/'+encodeURIComponent(routeSlug)+'/';
 const expectedReader=base+'/story.html?slug='+encodeURIComponent(p.slug);
 const entry=(manifest.stories||[]).find(x=>x.canonicalSlug===p.slug&&x.routeSlug===routeSlug&&!x.isAlias);
 if(!entry||entry.slug!==p.slug||entry.routeSlug!==routeSlug||entry.shareUrl!==expectedShare||entry.readerUrl!==expectedReader||!entry.hasCover||!entry.coverUrl)
  throw new Error('Slug của truyện chưa được tạo thành trang chia sẻ riêng trên Web. Hãy chờ Web đồng bộ rồi thử lại.');
 if(!p.image_url||entry.sourceCoverUrl!==p.image_url)throw new Error('Ảnh bìa trên Web chưa khớp ảnh bìa đang lưu trong CMS. Hãy lưu ảnh và chờ Web đồng bộ.');
 const expectedTitle=p.seo_title||p.title;
 if(entry.title!==expectedTitle)throw new Error('Tiêu đề trên trang chia sẻ chưa khớp với truyện trong CMS. Hãy chờ Web đồng bộ.');
 const page=await fetch(entry.shareUrl,{cache:'no-store'});
 if(!page.ok)throw new Error('Trang chia sẻ chưa sẵn sàng (HTTP '+page.status+'). Vui lòng thử lại sau khi Web triển khai.');
 const html=await page.text();
 if(!html.includes('property="og:image"')||!html.includes(entry.coverUrl)||!html.includes('property="og:title"'))
  throw new Error('Trang chia sẻ chưa có đủ Open Graph. Không sao chép link lúc này.');
 const image=await fetch(entry.coverUrl,{method:'HEAD',cache:'no-store'});
 if(!image.ok||!(image.headers.get('content-type')||'').toLowerCase().includes('image/jpeg'))
  throw new Error('Ảnh bìa chia sẻ chưa truy cập được. Vui lòng thử lại sau khi Web đồng bộ.');
 return {base,entry};
}
async function copyEditorShareUrl(){if(!editing)return toast('Hãy lưu truyện trước khi sao chép link');const p=P.find(x=>x.id===editing);if(!p)return toast('Không tìm thấy truyện đã lưu');if($('#pSlug').value.trim()!==p.slug||$('#pImage').value.trim()!==(p.image_url||''))return toast('Bạn vừa thay đổi slug hoặc ảnh bìa. Hãy lưu truyện trước khi sao chép link.');await copyPostUrl(editing)}
async function copyPostUrl(id){
 const p=P.find(x=>x.id===id);if(!p)return;
 try{const {entry}=await getVerifiedShareEntry(p);await navigator.clipboard.writeText(entry.shareUrl);toast('Đã xác minh trang và ảnh bìa trên Web. Đã sao chép link Facebook')}
 catch(e){toast(e.message||'Chưa thể xác minh link chia sẻ')}
}
async function openPostShareKit(id){
 const p=P.find(x=>x.id===id);if(!p)return;
 let verified;
 try{verified=await getVerifiedShareEntry(p)}catch(e){return toast(e.message||'Trang chia sẻ chưa sẵn sàng')}
 const entry=verified.entry,url=entry.shareUrl,image=entry.coverUrl;
 $('#modalBody').innerHTML='<div><h2>Chia sẻ truyện lên Facebook</h2><p class="sub">CMS đã kiểm tra trang chia sẻ và ảnh bìa công khai trên Web trước khi cho phép sao chép.</p>'+
 '<div style="margin:14px 0"><img src="'+esc(image)+'" alt="Ảnh bìa '+esc(p.title)+'" style="display:block;width:100%;max-height:340px;object-fit:contain;background:var(--panel2);border-radius:12px"><div class="row" style="margin-top:10px"><a class="outline" href="'+esc(image)+'" target="_blank" rel="noopener">Mở ảnh bìa để lưu</a><button class="outline" type="button" onclick="downloadPostCover(this.dataset.id)" data-id="'+esc(p.id)+'">Tải ảnh bìa</button></div></div>'+
 '<label>Link chia sẻ đã xác minh</label><div class="row" style="gap:8px"><input readonly value="'+esc(url)+'" style="flex:1;min-width:0"><button class="primary" type="button" onclick="copyPostUrl(this.dataset.id)" data-id="'+esc(p.id)+'">Sao chép link</button></div>'+
 '<label style="display:block;margin-top:14px">Nội dung bình luận NEXT PART</label><div class="row" style="gap:8px"><input readonly value="NEXT PART: '+esc(url)+'" style="flex:1;min-width:0"><button class="outline" type="button" onclick="copyNextPartComment(this.dataset.id)" data-id="'+esc(p.id)+'">Sao chép bình luận</button></div>'+
 '<p class="hint" style="margin-top:14px"><b>Đăng bài:</b> dán link và chờ Facebook tạo thẻ xem trước. <b>Bình luận NEXT PART:</b> tải ảnh bìa và đính kèm ảnh trực tiếp vào bình luận, sau đó dán nội dung NEXT PART.</p></div>';
 openModal();
}
async function downloadPostCover(id){
 const p=P.find(x=>x.id===id);if(!p)return;
 try{
  const {entry}=await getVerifiedShareEntry(p);
  const response=await fetch(entry.coverUrl,{cache:'no-store'});if(!response.ok)throw new Error('Không tải được ảnh bìa chia sẻ');
  const blob=await response.blob(),objectUrl=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=objectUrl;a.download=(makeShareSlug(p.slug||'orangestories')||'orangestories')+'-facebook-cover.jpg';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),1500);toast('Đã tải ảnh bìa Facebook 1200×630');
 }catch(e){toast(e.message||'Không tải được ảnh bìa')}
}
async function copyNextPartComment(id){
 const p=P.find(x=>x.id===id);if(!p)return;
 try{const {entry}=await getVerifiedShareEntry(p);const text='NEXT PART: '+entry.shareUrl;
  await navigator.clipboard.writeText(text);toast('Đã xác minh trang và ảnh bìa. Đã sao chép NEXT PART')}
 catch(e){toast(e.message||'Chưa thể xác minh link NEXT PART')}
}
async function posts(){
 if(!C.length)await loadC();
 const q=(window.postQuery||'').trim(),status=window.postStatus||'',cat=window.postCategory||'',type=window.postType||'';
 let query=db.from('posts').select('*',{count:'exact'}).order('created_at',{ascending:false});
 if(postMode==='trash')query=query.eq('status','trash');else if(postMode==='active')query=query.neq('status','trash');
 if(status)query=query.eq('status',status);if(cat)query=query.eq('category',cat);if(type)query=query.eq('post_type',type);
 if(q){const safe=q.replace(/[^a-zA-Z0-9 _-]/g,' ').trim().replace(/\s+/g,' ');if(safe)query=query.or('title.ilike.%'+safe+'%,slug.ilike.%'+safe+'%');}
 const from=postPage*postPageSize,to=from+postPageSize-1;
 const {data,error,count}=await query.range(from,to);if(error)throw error;P=data||[];
 let creatorNames={};const ids=[...new Set(P.map(x=>x.created_by).filter(Boolean))];
 if(can('Admin')&&ids.length){const pr=await db.from('profiles').select('id,display_name').in('id',ids);if(!pr.error)creatorNames=Object.fromEntries((pr.data||[]).map(x=>[x.id,x.display_name||x.id.slice(0,8)]));}
 const rows=P.map(p=>'<tr><td>'+(p.image_url?'<img class="thumb" loading="lazy" decoding="async" src="'+esc(p.image_url)+'" alt="">':'<div class="thumb"></div>')+'</td><td><b>'+esc(p.title)+'</b><div class="hint">/'+esc(p.slug)+'</div></td><td><code>'+esc(creatorNames[p.created_by]||(p.created_by===session.user.id?'Bạn':(p.created_by||'').slice(0,8)))+'</code></td><td>'+esc(p.category||'Không có danh mục')+'</td><td><span class="pill '+(p.status==='published'?'success':'')+'">'+(p.status==='published'?'Đã xuất bản':p.status==='trash'?'Thùng rác':'Bản nháp')+'</span></td><td>'+(p.views||0).toLocaleString('vi-VN')+'</td><td>'+new Date(p.published_at||p.created_at).toLocaleDateString('vi-VN')+'</td><td class="actions">'+(canEditPost(p)?'<button class="icon-btn" aria-label="Xem bài viết" title="Xem bài viết" onclick="openReaderPost(\''+p.id+'\')">↗</button><button class="icon-btn" aria-label="Sao chép link chia sẻ có ảnh bìa" title="Sao chép link chia sẻ Facebook có ảnh bìa" onclick="copyPostUrl(\''+p.id+'\')">▢</button><button class="icon-btn" aria-label="Sửa bài viết" title="Sửa bài viết" onclick="editPost(\''+p.id+'\')">✎</button>':'')+(can('Admin','Editor')?(p.status==='trash'?'<button class="icon-btn" title="Khôi phục" onclick="restorePost(\''+p.id+'\')">↶</button>':'<button class="icon-btn danger" title="Chuyển vào thùng rác" onclick="trashPost(\''+p.id+'\')">×</button>'):'')+'</td></tr>').join('');
 const total=count||0,pages=Math.max(1,Math.ceil(total/postPageSize));
 if(postPage>=pages){postPage=Math.max(0,pages-1);return posts();}
 $('#content').innerHTML='<div class="row between"><div><h1>Bài viết</h1><p class="sub">Phân trang tại Supabase · mỗi lần tải tối đa '+postPageSize+' bài.</p></div><div class="row"><input id="postSearch" placeholder="⌕ Tìm tiêu đề hoặc slug..." value="'+esc(q)+'" style="min-width:250px"><button class="outline" onclick="togglePostFilters()">☷ Bộ lọc</button>'+(can('Admin','Editor','Author')?'<button class="primary" onclick="editPost()">＋ Bài viết mới</button>':'')+'</div></div><div class="toolbar"><button class="outline" onclick="setPostMode(\'active\')">▣ Đang hoạt động</button><button class="outline" onclick="setPostMode(\'trash\')">▤ Thùng rác</button><button class="outline" onclick="setPostMode(\'all\')">Tất cả</button><span class="hint">'+total+' mục · trang '+(postPage+1)+'/'+pages+'</span></div><div id="postFilters" class="toolbar '+(window.filtersOpen?'':'hidden')+'"><select id="statusFilter"><option value="">Mọi trạng thái</option><option value="draft" '+(status==='draft'?'selected':'')+'>Bản nháp</option><option value="published" '+(status==='published'?'selected':'')+'>Đã xuất bản</option></select><select id="catFilter"><option value="">Mọi danh mục</option>'+C.map(x=>'<option value="'+esc(x.name)+'" '+(cat===x.name?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select><select id="typeFilter"><option value="">Mọi loại</option><option value="post" '+(type==='post'?'selected':'')+'>Bài thường</option><option value="chapter" '+(type==='chapter'?'selected':'')+'>Chương</option></select><button class="outline" onclick="clearPostFilters()">Xóa lọc</button></div><div class="table-wrap"><table><thead><tr><th>ẢNH</th><th>TIÊU ĐỀ</th><th>NGƯỜI TẠO</th><th>DANH MỤC</th><th>TRẠNG THÁI</th><th>LƯỢT XEM</th><th>NGÀY</th><th>HÀNH ĐỘNG</th></tr></thead><tbody>'+(rows||'<tr><td colspan="8" style="text-align:center;padding:38px">Chưa có bài viết.</td></tr>')+'</tbody></table></div><div class="pagination"><button class="outline smallbtn" '+(postPage===0?'disabled':'')+' onclick="changePostPage(-1)">← Trước</button><span class="hint">Trang '+(postPage+1)+' / '+pages+'</span><button class="outline smallbtn" '+(postPage+1>=pages?'disabled':'')+' onclick="changePostPage(1)">Sau →</button></div>';
 $('#postSearch').onchange=e=>{window.postQuery=e.target.value;postPage=0;posts()};$('#postSearch').onkeydown=e=>{if(e.key==='Enter'){window.postQuery=e.target.value;postPage=0;posts()}};
 ['statusFilter','catFilter','typeFilter'].forEach(id=>{const el=$('#'+id);if(el)el.onchange=()=>{window.postStatus=$('#statusFilter').value;window.postCategory=$('#catFilter').value;window.postType=$('#typeFilter').value;postPage=0;posts()}});
}
function changePostPage(delta){postPage=Math.max(0,postPage+delta);posts();}

function setPostMode(m){postMode=m;postPage=0;posts()}
function togglePostFilters(){window.filtersOpen=!window.filtersOpen;$('#postFilters').classList.toggle('hidden',!window.filtersOpen)}
function clearPostFilters(){window.postStatus='';window.postCategory='';window.postType='';window.postQuery='';postPage=0;posts()}
function slugify(v){return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function editPost(id){
 if(!can('Admin','Editor','Author'))return toast('Vai trò hiện tại không được tạo bài');
 let p=P.find(x=>x.id===id)||{title:'',slug:'',status:'draft',category:'',content:'',image_url:'',seo_title:'',seo_description:'',lang:'EN',post_type:'post',aliases:[],translations:{},intro_content:'',audio_youtube_url:'',skip_intro:false,published_at:null,scheduled_at:null,featured:false};
 if(id&&!canEditPost(p))return toast('Bạn chỉ được sửa bản nháp của chính mình');
 editing=id||null;slugManuallyEdited=!!(id&&p.slug);lang=p.lang||'EN';window.postDraft={...p,translations:p.translations||{},aliases:p.aliases||[]};
 const tr=window.postDraft.translations[lang]||{},title=tr.title??p.title??'',content=tr.content??p.content??'';
 $('#modalBox').classList.add('post-editor-modal');
 $('#modalBody').innerHTML='<div class="clone-box"><label>NHÂN BẢN TỪ URL</label><div class="row"><input id="pUrl" placeholder="https://example.com/blog/post"><button class="outline" onclick="clonePostFromUrl()">▣ Nhân bản</button></div><p class="hint">Trang nguồn cần cho phép truy cập từ trình duyệt (CORS).</p></div><div class="post-editor-head"><div><h1>'+(id?'Sửa bài viết':'Bài viết mới')+'</h1><p class="sub">Soạn thảo, phân chương và tối ưu SEO</p></div><div class="post-editor-actions"><span class="hint" id="autosaveState">Chưa lưu</span><button class="outline" onclick="analyzeChapters()">☷ Phân tích nhanh</button><button class="primary" onclick="savePost()">▣ Lưu bài viết</button></div></div><div class="post-editor-layout"><main class="post-editor-main"><div class="row langtabs"><b>NGÔN NGỮ:</b>'+['EN','VI','ZH','KO'].map(x=>'<button class="outline '+(lang===x?'active':'')+'" onclick="switchPostLang(\''+x+'\')">'+x+'</button>').join('')+'</div><div class="field"><label>TIÊU ĐỀ CHIẾN DỊCH ('+lang+')</label><input id="pTitle" class="title-input" value="'+esc(title)+'" placeholder="Nhập tiêu đề..." oninput="autoSlug();updateSeoPreview();schedulePostAutosave()"></div><div class="field"><label>SLUG / ĐƯỜNG DẪN (DÙNG CHUNG VỚI WEB)</label><div class="row"><input id="pSlug" value="'+esc(p.slug)+'" placeholder="ten-bai-viet" oninput="slugManuallyEdited=true;updateSeoPreview();schedulePostAutosave()"><button class="outline" onclick="autoSlug(true)">✦ Tạo lại URL</button></div><section class="form-card" style="margin-top:10px"><b>LIÊN KẾT WEB TRUYỆN</b><label>Link chia sẻ riêng của truyện – dùng để dán lên Facebook</label><div class="row" style="gap:8px"><input id="pShareUrl" readonly value="" style="flex:1;min-width:0"><button type="button" class="outline" onclick="copyEditorShareUrl()">Sao chép link đã xác minh</button></div><div class="row" style="gap:10px;align-items:center;margin:10px 0"><img id="shareCoverPreview" src="" alt="" style="width:76px;height:76px;object-fit:cover;border-radius:8px;background:var(--panel2);display:none"><div style="min-width:0"><b id="sharePreviewTitle">Ảnh bìa và tiêu đề của truyện</b><div class="hint" id="sharePreviewDesc">Ảnh sẽ lấy từ mục ẢNH ĐẠI DIỆN bên cạnh.</div><small class="hint">orange030901.github.io</small></div></div><label>Trang đọc truyện khi người đọc nhấp vào</label><a id="pReaderUrl" href="#" target="_blank" rel="noopener" style="display:block;overflow-wrap:anywhere">Chưa có slug</a><p class="hint">Slug này được dùng trực tiếp để tìm truyện trên Web. Ảnh xem trước lấy từ mục ẢNH ĐẠI DIỆN của chính truyện trong CMS.</p></section></div><div class="alias-row"><label>SLUG THAY THẾ / ALIAS</label><div class="row"><input id="pAlias" placeholder="Nhập alias rồi nhấn Thêm"><button class="outline" onclick="addPostAlias()">＋ Thêm alias</button></div><div id="aliasList" class="alias-list">'+renderAliases()+'</div></div><div class="form-card" style="margin:14px 0"><label>GIỚI THIỆU / MÔ TẢ TRUYỆN</label><textarea id="pIntro" rows="4" placeholder="Mô tả truyện..." oninput="schedulePostAutosave()">'+esc(p.intro_content||'')+'</textarea><label>URL AUDIO YOUTUBE</label><input id="pAudio" value="'+esc(p.audio_youtube_url||'')+'" placeholder="https://www.youtube.com/watch?v=..." oninput="schedulePostAutosave()"><label style="display:flex;gap:9px;align-items:center"><input id="pSkipIntro" type="checkbox" '+(p.skip_intro?'checked':'')+'> Bỏ qua giới thiệu — chuyển thẳng tới Chương 1</label></div><div class="field"><label>CHẾ ĐỘ NỘI DUNG</label><div class="segmented"><button id="normalMode" class="'+(p.post_type!=='chapter'?'active':'')+'" onclick="setPostType(\'post\')">Bình thường</button><button id="chapterMode" class="'+(p.post_type==='chapter'?'active':'')+'" onclick="setPostType(\'chapter\')">Chương</button></div></div><div class="row between" style="margin:14px 0"><b>GIỚI THIỆU / MÔ TẢ</b><button class="primary" style="background:#f59e0b" onclick="analyzeChaptersAI()">✦ AI phân tích & tự lưu</button></div><div class="editor-tools">'+['↶','↷','B','I','U','≡','H1','H2','•','1.','🔗','❞','▧','▶','—'].map((x,i)=>'<button title="'+x+'" onclick="formatEditor('+i+')">'+x+'</button>').join('')+'</div><div id="pContent" class="editor post-content-editor" contenteditable="true" data-placeholder="Viết nội dung của bạn ở đây..." oninput="schedulePostAutosave()">'+clean(content)+'</div><div class="row between" style="margin-top:12px"><button class="outline" onclick="analyzeChapters()">Phân tích nhanh cấu trúc chương</button><span class="hint">Nhận diện tiêu đề dạng Chapter 1: TITLE</span></div><div id="chapterAnalysis" class="analysis-panel hidden"></div><section id="chapterManager" class="form-card" style="margin-top:24px"><div class="row between"><div><b>QUẢN LÝ CHƯƠNG</b><div class="hint">Mỗi chương được lưu riêng trong Supabase.</div></div><button class="primary" onclick="addChapter()">＋ Thêm chương</button></div><div id="chapterList" style="margin-top:14px">Đang tải chương...</div></section></main><aside class="post-editor-side"><section class="form-card"><h3>ẢNH ĐẠI DIỆN</h3><p class="hint">Bắt buộc có ảnh khi xuất bản để link chia sẻ tự hiển thị ảnh bìa trên Facebook.</p><div class="cover-preview" id="coverPreview">'+(p.image_url?'<img src="'+esc(p.image_url)+'">':'<span>▧<br>CHỌN ẢNH</span>')+'</div><div class="row"><button type="button" class="outline smallbtn" onclick="openMediaPicker()">Chọn từ thư viện</button><label class="outline upload-label">Tải ảnh từ máy<input id="pImageFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onchange="uploadPostCover(this)"></label></div><label>HOẶC DÁN URL</label><input id="pImage" value="'+esc(p.image_url||'')+'" placeholder="https://..." oninput="updateCoverPreview();updateSeoPreview();schedulePostAutosave()"></section><section class="form-card"><h3>THIẾT LẬP XUẤT BẢN</h3><label>TRẠNG THÁI HIỆN TẠI</label><select id="pStatus" onchange="schedulePostAutosave()"><option value="draft" '+(p.status==='draft'?'selected':'')+'>Bản nháp</option><option value="published" '+(p.status==='published'?'selected':'')+(can('Admin','Editor')?'':' disabled')+'>Đã xuất bản</option><option value="trash" '+(p.status==='trash'?'selected':'')+(can('Admin','Editor')?'':' disabled')+'>Thùng rác</option></select><label>NGÀY XUẤT BẢN</label><input id="pDate" type="datetime-local" value="'+(p.published_at?new Date(p.published_at).toISOString().slice(0,16):'')+'" onchange="schedulePostAutosave()"><label>LỊCH XUẤT BẢN (cần scheduler)</label><input id="pSchedule" type="datetime-local" value="'+(p.scheduled_at?new Date(p.scheduled_at).toISOString().slice(0,16):'')+'" onchange="schedulePostAutosave()"><label style="display:flex;gap:8px;align-items:center"><input id="pFeatured" type="checkbox" '+(p.featured?'checked':'')+' onchange="schedulePostAutosave()"> Đánh dấu nổi bật</label><label>DANH MỤC</label><select id="pCategory"><option value="">Không có danh mục</option>'+C.map(x=>'<option '+(p.category===x.name?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></section><section class="form-card"><div class="row between"><h3>CÀI ĐẶT SEO</h3><span class="pill">'+lang+'</span></div><label>TIÊU ĐỀ SEO <small id="seoTitleCount">0/60</small></label><input id="pSeo" maxlength="60" value="'+esc(p.seo_title||'')+'" placeholder="Mặc định: Dùng tiêu đề bài viết" oninput="updateSeoPreview()"><label>MÔ TẢ SEO <small id="seoDescCount">0/160</small></label><textarea id="pDesc" maxlength="160" placeholder="Mặc định: Tự trích đoạn từ nội dung" oninput="updateSeoPreview()">'+esc(p.seo_description||'')+'</textarea><div class="seo-preview"><small>XEM TRƯỚC TÌM KIẾM</small><b id="seoPreviewTitle">'+esc(p.seo_title||title||'Tiêu đề bài viết của bạn')+'</b><span id="seoPreviewUrl">orangestories.com/blog/'+esc(p.slug||'slug')+'</span><p id="seoPreviewDesc">'+esc(p.seo_description||'Nhập mô tả tùy chỉnh để xem trên Google...')+'</p></div></section><div class="row between"><button class="outline" onclick="closePostEditor()">Hủy</button><button class="primary" onclick="savePost()">Lưu bài viết</button></div></aside></div>';
 $('#modalBox').style.width='min(1500px,98vw)';$('#modalBox').style.maxHeight='96vh';$('#modalBox').style.padding='24px';openModal();updateSeoPreview();$('#chapterManager').classList.toggle('hidden',p.post_type!=='chapter');loadChapterManager();
}
function closePostEditor(){clearTimeout(autoSaveTimer);$('#modalBox').classList.remove('post-editor-modal');$('#modalBox').style.width='';$('#modalBox').style.maxHeight='';$('#modalBox').style.padding='';closeModal()}
function closePostEditorForNavigation(){$('#modalBox').classList.remove('post-editor-modal');$('#modalBox').style.width='';$('#modalBox').style.maxHeight='';$('#modalBox').style.padding='';closeModal()}
function renderAliases(){return (window.postDraft?.aliases||[]).map((a,i)=>'<span class="alias-chip">'+esc(a)+' <button onclick="removePostAlias('+i+')">×</button></span>').join('')}
function addPostAlias(){let v=$('#pAlias').value.trim();if(!v)return;window.postDraft.aliases=window.postDraft.aliases||[];if(!window.postDraft.aliases.includes(v))window.postDraft.aliases.push(v);$('#pAlias').value='';$('#aliasList').innerHTML=renderAliases()}
function removePostAlias(i){window.postDraft.aliases.splice(i,1);$('#aliasList').innerHTML=renderAliases()}
function switchPostLang(l){let d=window.postDraft;d.translations=d.translations||{};d.translations[lang]={title:$('#pTitle').value,content:$('#pContent').innerHTML};lang=l;let t=d.translations[l]||{};$('#pTitle').value=t.title??(l===d.lang?d.title:'');$('#pContent').innerHTML=clean(t.content??(l===d.lang?d.content:''));$$('.langtabs button').forEach(b=>b.classList.toggle('active',b.textContent===l));updateSeoPreview()}
function setPostType(t){window.postDraft.content_mode=t;window.postDraft.post_type=t;$('#normalMode').classList.toggle('active',t==='post');$('#chapterMode').classList.toggle('active',t==='chapter');$('#chapterManager').classList.toggle('hidden',t!=='chapter');if(t==='chapter')loadChapterManager()}
function autoSlug(force=false){const el=$('#pSlug'),title=$('#pTitle')?.value||'';if(force||!slugManuallyEdited){const next=slugify(title);if(next)el.value=next}updateSeoPreview();return el?.value||''}
function formatEditor(i){const commands=['undo','redo','bold','italic','underline','justifyLeft','formatBlock','formatBlock','insertUnorderedList','insertOrderedList','createLink','formatBlock','insertImage','insertHTML','insertHorizontalRule'];if(i===6||i===7)document.execCommand('formatBlock',false,i===6?'H1':'H2');else if(i===10){let u=prompt('Nhập URL liên kết');if(u&&/^https?:\/\//i.test(u))document.execCommand('createLink',false,u)}else if(i===12){let u=prompt('URL ảnh');if(u&&/^https?:\/\//i.test(u))document.execCommand('insertImage',false,u)}else if(i===13){let u=prompt('URL video YouTube');if(u&&/^https?:\/\//i.test(u))document.execCommand('insertHTML',false,'<p><a href="'+esc(u)+'" target="_blank" rel="noopener">▶ Xem video</a></p>')}else document.execCommand(commands[i],false)}
function updateCoverPreview(){let u=$('#pImage').value.trim();$('#coverPreview').innerHTML=u?'<img src="'+esc(u)+'" alt="">':'<span>▧<br>CHỌN ẢNH</span>';const image=$('#coverPreview img');if(image)image.onerror=()=>{$('#coverPreview').textContent='Không tải được ảnh'};updateSeoPreview()}
async function uploadPostCover(input){let f=input.files?.[0];if(!f)return;if(f.size>5*1024*1024||!/^image\/(jpeg|png|webp|gif)$/.test(f.type))return toast('Chỉ nhận JPG/PNG/WEBP/GIF tối đa 5MB');try{let path=session.user.id+'/'+crypto.randomUUID()+'-'+f.name.replace(/[^a-zA-Z0-9._-]/g,'_');let {error}=await db.storage.from('cms-media').upload(path,f,{contentType:f.type,upsert:false});if(error)throw error;let url=db.storage.from('cms-media').getPublicUrl(path).data.publicUrl;$('#pImage').value=url;updateCoverPreview();schedulePostAutosave();toast('Đã tải ảnh lên Storage và lưu ảnh vào bản nháp')}catch(e){err(e)}}
async function openMediaPicker(){
 try{
  const {data,error}=await db.storage.from('cms-media').list('',{limit:200,sortBy:{column:'created_at',order:'desc'}});
  if(error)throw error;
  const files=(data||[]).filter(f=>f.name&&!f.name.endsWith('/'));
  const html=files.map(f=>{const u=db.storage.from('cms-media').getPublicUrl(f.name).data.publicUrl;return '<button type="button" class="media-pick" onclick="chooseMediaImage('+JSON.stringify(u).replace(/"/g,'&quot;')+')"><img src="'+esc(u)+'" alt=""><small>'+esc(f.name)+'</small></button>'}).join('');
  $('#modalBox').classList.remove('post-editor-modal');$('#modalBox').style.width='min(1100px,96vw)';$('#modalBox').style.maxHeight='90vh';$('#modalBody').innerHTML='<div class="row between"><div><h2>Chọn ảnh từ thư viện</h2><p class="hint">Ảnh trong Supabase Storage · cms-media</p></div><button class="outline" onclick="closeModal()">Đóng</button></div><div class="media-picker-grid">'+(html||'<p>Thư viện chưa có ảnh.</p>')+'</div>';openModal();
 }catch(e){err(e)}
}
function chooseMediaImage(url){$('#pImage').value=url;updateCoverPreview();schedulePostAutosave();closeModal();$('#modalBox').classList.add('post-editor-modal')}
function updateSeoPreview(){if(!$('#pTitle'))return;let t=$('#pSeo').value||$('#pTitle').value||'Tiêu đề bài viết của bạn',d=$('#pDesc').value||($('#pIntro')?.value||$('#pContent').innerText||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,155),s=$('#pSlug').value.trim(),base=(cfg.READER_SITE_URL||'https://orange030901.github.io/WebOrangeStories/').replace(/\/$/,''),valid=/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s),img=$('#pImage')?.value.trim()||'';$('#seoPreviewTitle').textContent=t;$('#seoPreviewUrl').textContent=base+'/story.html?slug='+encodeURIComponent(s||'slug');$('#seoPreviewDesc').textContent=d||'Nhập mô tả tùy chỉnh để xem trên Google...';$('#seoTitleCount').textContent=$('#pSeo').value.length+'/60';$('#seoDescCount').textContent=$('#pDesc').value.length+'/160';const share=$('#pShareUrl'),reader=$('#pReaderUrl');if(share)share.value=valid?base+'/s/'+encodeURIComponent(makeShareSlug(s))+'/':'Hãy nhập slug hợp lệ';if(reader){reader.textContent=valid?base+'/story.html?slug='+encodeURIComponent(s):'Chưa có slug hợp lệ';reader.href=valid?base+'/story.html?slug='+encodeURIComponent(s):'#';reader.style.pointerEvents=valid?'auto':'none';reader.style.opacity=valid?'1':'.55'}const preview=$('#shareCoverPreview'),pt=$('#sharePreviewTitle'),pd=$('#sharePreviewDesc');if(preview){preview.style.display=img?'block':'none';if(img)preview.src=img;else preview.removeAttribute('src')}if(pt)pt.textContent=t;if(pd)pd.textContent=d||'Chưa có mô tả truyện'}
async function clonePostFromUrl(){const url=$('#pUrl').value.trim();if(!/^https?:\/\//i.test(url))return toast('Vui lòng nhập URL hợp lệ');try{toast('Đang tải nội dung URL...');const res=await fetch(url);if(!res.ok)throw Error('HTTP '+res.status);const doc=new DOMParser().parseFromString(await res.text(),'text/html'),title=doc.querySelector('h1')?.textContent||doc.title||'',desc=doc.querySelector('meta[name="description"]')?.content||'',img=doc.querySelector('meta[property="og:image"]')?.content||'',body=doc.querySelector('article')||doc.querySelector('main')||doc.body;$('#pTitle').value=title.trim();$('#pContent').innerHTML=clean(body.innerHTML);$('#pDesc').value=desc;if(img)$('#pImage').value=new URL(img,url).href;autoSlug(true);updateCoverPreview();updateSeoPreview();toast('Đã nhập nội dung từ URL')}catch(e){toast('Không thể lấy URL (có thể do CORS). Hãy tải nội dung và dán thủ công.')}}

let editorChapters=[];
async function loadChapterManager(){
 const host=$('#chapterList');if(!host)return;
 if(!editing){host.innerHTML='<p class="hint">Hãy lưu thông tin truyện trước, sau đó thêm các chương.</p>';return}
 host.textContent='Đang tải chương...';
 try{const {data,error}=await db.from('post_chapters').select('*').eq('post_id',editing).order('sort_order',{ascending:true}).order('chapter_number',{ascending:true});if(error)throw error;editorChapters=data||[];renderChapterManager();if(editorChapters.length){window.postDraft.content_mode='chapter';$('#normalMode')?.classList.remove('active');$('#chapterMode')?.classList.add('active');$('#chapterManager')?.classList.remove('hidden')}}catch(e){host.innerHTML='<p class="hint">Không tải được chương: '+esc(e.message)+'</p>';console.error(e)}
}
function renderChapterManager(){
 const host=$('#chapterList');if(!host)return;
 if(!editorChapters.length){host.innerHTML='<p class="hint">Chưa có chương. Nhấn “Thêm chương” hoặc dùng AI tách chương.</p>';return}
 host.innerHTML=editorChapters.map((c,i)=>'<details class="chapter-item" data-chapter-id="'+c.id+'" draggable="true" ondragstart="chapterDragStart(event,'+JSON.stringify(c.id)+')" ondragover="chapterDragOver(event)" ondrop="chapterDrop(event,'+JSON.stringify(c.id)+')" ondragend="chapterDragEnd(event)" style="border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0"><summary style="cursor:grab;display:flex;gap:12px;align-items:center"><span title="Kéo để sắp xếp" class="chapter-drag-handle">⠿</span><span class="pill">'+String(c.chapter_number).padStart(2,'0')+'</span><b style="flex:1">'+esc(c.title)+'</b><span class="hint">👁 '+(c.views||0)+'</span><span class="pill">'+(c.status==='published'?'Đã xuất bản':c.status==='trash'?'Thùng rác':'Bản nháp')+'</span></summary><div style="padding-top:12px"><label>TIÊU ĐỀ CHƯƠNG</label><input id="chapterTitle-'+c.id+'" value="'+esc(c.title)+'" style="width:100%"><label>SLUG</label><input id="chapterSlug-'+c.id+'" value="'+esc(c.slug||'')+'" style="width:100%"><label>ẢNH ĐẦU CHƯƠNG</label><div class="row" style="gap:8px;align-items:center"><input id="chapterImage-'+c.id+'" value="'+esc(c.image_url||'')+'" placeholder="URL ảnh hoặc tải ảnh lên" style="flex:1;min-width:0"><label class="outline smallbtn" style="cursor:pointer">Tải ảnh<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style="display:none" onchange="uploadChapterImage(\''+c.id+'\',this)"></label></div>'+(c.image_url?'<img src="'+esc(c.image_url)+'" alt="Ảnh đầu chương" style="display:block;max-width:220px;max-height:140px;object-fit:cover;border-radius:8px;margin:8px 0">':'')+'<label>NỘI DUNG CHƯƠNG</label><textarea id="chapterContent-'+c.id+'" rows="12" style="width:100%">'+esc(c.content||'')+'</textarea><label>TRẠNG THÁI</label><select id="chapterStatus-'+c.id+'"><option value="draft" '+(c.status==='draft'?'selected':'')+'>Bản nháp</option><option value="published" '+(c.status==='published'?'selected':'')+'>Đã xuất bản</option><option value="trash" '+(c.status==='trash'?'selected':'')+'>Thùng rác</option></select><div class="row between" style="margin-top:12px"><div class="row"><button class="outline smallbtn" onclick="moveChapter(\''+c.id+'\',-1)">↑ Lên</button><button class="outline smallbtn" onclick="moveChapter(\''+c.id+'\',1)">↓ Xuống</button></div><div class="row"><button class="danger smallbtn" onclick="deleteChapter(\''+c.id+'\')">Xóa chương</button><button class="primary smallbtn" onclick="saveChapter(\''+c.id+'\')">Lưu chương</button></div></div></div></details>').join('');
}
async function addChapter(){
 if(!editing){toast('Hãy lưu truyện trước khi thêm chương');return}
 const userId=await requireAuthUserId();
 const next=editorChapters.reduce((m,c)=>Math.max(m,Number(c.chapter_number)||0),0)+1;
 const {data,error}=await db.from('post_chapters').insert({post_id:editing,chapter_number:next,title:'Chapter '+next+': Tiêu đề chương',slug:'chapter-'+next,content:'',status:'draft',sort_order:editorChapters.length,created_by:userId}).select('*').single();
 if(error)return err(error);editorChapters.push(data);renderChapterManager();toast('Đã thêm chương '+next);
}
async function uploadChapterImage(id,input){
 const file=input.files?.[0];if(!file)return;
 if(file.size>5*1024*1024||!/^image\/(jpeg|png|webp|gif)$/.test(file.type)){input.value='';return toast('Chỉ nhận JPG/PNG/WEBP/GIF tối đa 5MB')}
 try{
  const userId=await requireAuthUserId();
  const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const path=userId+'/chapters/'+crypto.randomUUID()+'-'+safe;
  const {error}=await db.storage.from('cms-media').upload(path,file,{contentType:file.type,upsert:false});
  if(error)throw error;
  const url=db.storage.from('cms-media').getPublicUrl(path).data.publicUrl;
  const field=$('#chapterImage-'+id);if(field)field.value=url;
  toast('Đã tải ảnh chương lên Storage. Nhấn Lưu chương để lưu ảnh.');
 }catch(e){err(e)}finally{input.value=''}
}
async function saveChapter(id){
 const c=editorChapters.find(x=>x.id===id);if(!c)return;
 const title=$('#chapterTitle-'+id).value.trim();if(!title)return toast('Nhập tiêu đề chương');
 const status=$('#chapterStatus-'+id).value;
 if(can('Author')&&!can('Admin','Editor')&&status!=='draft')return toast('Author chỉ được lưu chương ở trạng thái nháp');
 const payload={title,slug:slugify($('#chapterSlug-'+id).value||title),content:$('#chapterContent-'+id).value,image_url:$('#chapterImage-'+id)?.value.trim()||null,status,published_at:status==='published'?(c.published_at||new Date().toISOString()):null,updated_at:new Date().toISOString()};
 const {error}=await db.from('post_chapters').update(payload).eq('id',id);if(error)return err(error);
 Object.assign(c,payload);renderChapterManager();toast('Đã lưu chương');
}
async function deleteChapter(id){
 if(!confirm('Xóa vĩnh viễn chương này?'))return;
 const {error}=await db.from('post_chapters').delete().eq('id',id);if(error)return err(error);
 editorChapters=editorChapters.filter(x=>x.id!==id);renderChapterManager();toast('Đã xóa chương');
}
let draggedChapterId=null;
function chapterDragStart(event,id){draggedChapterId=id;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',id);event.currentTarget.classList.add('dragging')}
function chapterDragOver(event){event.preventDefault();event.dataTransfer.dropEffect='move';const card=event.currentTarget.closest('.chapter-item');if(card)card.classList.add('drag-over')}
function chapterDragEnd(event){$$('.chapter-item').forEach(x=>x.classList.remove('dragging','drag-over'));draggedChapterId=null}
async function chapterDrop(event,targetId){
 event.preventDefault();const sourceId=draggedChapterId||event.dataTransfer.getData('text/plain');$$('.chapter-item').forEach(x=>x.classList.remove('dragging','drag-over'));
 if(!sourceId||sourceId===targetId)return;
 const from=editorChapters.findIndex(x=>x.id===sourceId),to=editorChapters.findIndex(x=>x.id===targetId);if(from<0||to<0)return;
 const previous=[...editorChapters];const [item]=editorChapters.splice(from,1);editorChapters.splice(to,0,item);renderChapterManager();
 try{const {error}=await db.rpc('reorder_post_chapters',{p_post_id:editing,p_chapter_ids:editorChapters.map(x=>x.id)});if(error)throw error;editorChapters.forEach((c,i)=>{c.chapter_number=i+1;c.sort_order=i});renderChapterManager();toast('Đã cập nhật thứ tự chương')}
 catch(e){editorChapters=previous;renderChapterManager();err(e)}
}
async function moveChapter(id,delta){
 const i=editorChapters.findIndex(x=>x.id===id),j=i+delta;if(i<0||j<0||j>=editorChapters.length)return;
 const previous=[...editorChapters];[editorChapters[i],editorChapters[j]]=[editorChapters[j],editorChapters[i]];
 try{const {error}=await db.rpc('reorder_post_chapters',{p_post_id:editing,p_chapter_ids:editorChapters.map(x=>x.id)});if(error)throw error;editorChapters.forEach((c,k)=>{c.chapter_number=k+1;c.sort_order=k});renderChapterManager();toast('Đã đổi thứ tự chương')}
 catch(e){editorChapters=previous;renderChapterManager();err(e)}
}

let quickChapterDrafts=[];
async function analyzeChapters(){
 const panel=$('#chapterAnalysis');
 const source=$('#pContent')?.innerText?.trim()||'';
 if(!source)return toast('Hãy nhập nội dung truyện trước khi phân tích');
 if(source.length>180000)return toast('Nội dung quá dài. Hãy chia nhỏ trước khi phân tích nhanh.');
 panel.classList.remove('hidden');
 panel.innerHTML='<p class="hint">Đang tự lưu truyện trước khi phân tích cấu trúc chương…</p>';
 try{await ensureDraftPostForAI()}
 catch(e){panel.innerHTML='<p class="hint">Không thể lưu truyện nên chưa chạy phân tích: '+esc(e.message)+'</p>';err(e);return}
 const doc=new DOMParser().parseFromString($('#pContent').innerHTML,'text/html');
 const prefixRe=/^(?:chapter|chap(?:ter)?|ch\.?|episode|ep\.?|part|volume|vol\.?|book|cap[ií]tulo|cap\.?|chương)\s*(\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:(?:[:：—–-]|\.)\s*|\s+)?(.*?)\s*$/i;
 const numberedRe=/^(\d{1,3}|[ivxlcdm]+)\s*[.)：:\-—–]\s*(.+?)\s*$/i;
 const parseHeading=value=>{
  const text=(value||'').replace(/\s+/g,' ').trim();
  let m=text.match(prefixRe);
  if(m)return {number:m[1],title:(m[2]||'').trim()||('Chapter '+m[1])};
  m=text.match(numberedRe);
  if(m)return {number:m[1],title:m[2].trim()};
  return null;
 };
 const candidates=[...doc.body.querySelectorAll('h1,h2,h3,h4,p,li,div')].filter(el=>{
  const text=(el.innerText||el.textContent||'').replace(/\s+/g,' ').trim();
  if(text.length>180||!parseHeading(text))return false;
  if(el.matches('div')&&el.querySelector('h1,h2,h3,h4,p,li,div'))return false;
  return true;
 });
 panel.classList.remove('hidden');quickChapterDrafts=[];
 if(!candidates.length){panel.innerHTML='<b>Chưa nhận diện được chương</b><p>Hỗ trợ: <code>chapter 1 tiêu đề</code>, <code>CHAPTER 1: Tiêu đề</code>, <code>Chapter 1 — Tiêu đề</code>, <code>Chương 1: Tiêu đề</code>, <code>Capítulo 1: Título</code>, <code>Episode 1: Title</code>, <code>Part 1: Title</code> hoặc <code>1. Tiêu đề</code>.</p>';return}
 candidates.forEach((heading,i)=>{
  const match=parseHeading(heading.innerText||heading.textContent||'');
  const range=doc.createRange();range.setStartAfter(heading);
  if(candidates[i+1])range.setEndBefore(candidates[i+1]);else range.setEnd(doc.body,doc.body.childNodes.length);
  const holder=doc.createElement('div');holder.appendChild(range.cloneContents());
  quickChapterDrafts.push({sourceNumber:match.number,title:match.title,content:clean(holder.innerHTML.trim()),skip:false});
 });
 panel.innerHTML='<div class="ai-chapter-result"><b>Đã nhận diện '+quickChapterDrafts.length+' tiêu đề chương</b><p class="hint">Bỏ chọn những mục bạn không muốn tách thành chương. Nội dung của mục bỏ chọn sẽ được gộp vào phần trước đó, không bị mất.</p><ol>'+quickChapterDrafts.map((x,i)=>'<li style="margin:9px 0"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" '+(!x.skip?'checked':'')+' onchange="toggleQuickChapter('+i+',this.checked)" style="width:auto;margin-top:3px"><span><b>Chapter '+esc(x.sourceNumber)+': '+esc(x.title)+'</b><span class="hint"> · '+x.content.length.toLocaleString('vi-VN')+' ký tự</span></span></label></li>').join('')+'</ol><p class="hint">Các chương được chọn sẽ tự động xuất bản ngay sau khi chuyển. Không gọi AI ở bước này.</p><div class="row between"><span class="hint" id="quickChapterSelectedCount">'+quickChapterDrafts.filter(x=>!x.skip).length+' / '+quickChapterDrafts.length+' được chọn</span><button class="primary" onclick="createChaptersFromQuickAnalysis()">Chuyển chương đã chọn</button></div></div>';
}
function toggleQuickChapter(index,checked){
 const item=quickChapterDrafts[index];if(!item)return;item.skip=!checked;
 const count=quickChapterDrafts.filter(x=>!x.skip).length;
 const label=$('#quickChapterSelectedCount');if(label)label.textContent=count+' / '+quickChapterDrafts.length+' được chọn';
 const button=$('#chapterAnalysis button.primary');if(button)button.textContent='Chuyển '+count+' chương đã chọn';
}
async function requireAuthUserId(){
 const {data,error}=await db.auth.getSession();
 if(error)throw error;
 if(!data?.session?.user?.id){session=null;profile=null;throw new Error('Phiên đăng nhập đã hết hạn hoặc chưa sẵn sàng. Hãy đăng nhập lại CMS rồi thử chuyển chương.')}
 session=data.session;
 if(!profile||profile.id!==session.user.id)await getProfile();
 if(!can('Admin','Editor','Author'))throw new Error('Tài khoản hiện tại không có quyền tạo chương.');
 return session.user.id;
}
async function createChaptersFromQuickAnalysis(){
 if(window.__orangeQuickCreateBusy)return toast('Đang chuyển chương, vui lòng chờ.');
 window.__orangeQuickCreateBusy=true;const actionButton=$('#chapterAnalysis button.primary');if(actionButton)actionButton.disabled=true;
 if(!quickChapterDrafts.length)return toast('Chưa có kết quả phân tích nhanh');
 try{
  const userId=await requireAuthUserId();
  // Save current editor fields as a draft automatically before creating chapter rows.
  if(!editing)await ensureDraftPostForAI();
  else await ensureDraftPostForAI();
  if(!editing)throw new Error('CMS chưa tạo được bản nháp truyện. Hãy kiểm tra quyền lưu và thử lại.');
  if(!can('Admin','Editor'))throw new Error('Tự động xuất bản chương chỉ dành cho Admin hoặc Editor. Hãy nhờ Admin/Editor chuyển chương.');
  const selected=quickChapterDrafts.filter(c=>!c.skip);
  if(!selected.length)return toast('Bạn đã bỏ chọn tất cả chương. Không có dữ liệu nào được chuyển.');
  const {data:existing,error:loadError}=await db.from('post_chapters').select('id,chapter_number').eq('post_id',editing).order('chapter_number',{ascending:true});
  if(loadError)throw loadError;
  const current=existing||[];
  if(current.length&&!confirm('Truyện đã có '+current.length+' chương. Các chương mới sẽ được thêm tiếp theo, không ghi đè chương cũ. Tiếp tục?'))return;
  const start=current.reduce((m,c)=>Math.max(m,Number(c.chapter_number)||0),0);
  const merged=[];let leadingSkippedContent='';
  quickChapterDrafts.forEach(c=>{
   const skippedBlock='<h2>Chapter '+esc(c.sourceNumber)+': '+esc(c.title)+'</h2>'+(c.content||'');
   if(c.skip){
    if(merged.length)merged[merged.length-1].content+=skippedBlock;
    else leadingSkippedContent+=skippedBlock;
    return;
   }
   merged.push({...c,content:leadingSkippedContent+(c.content||'')});leadingSkippedContent='';
  });
  const rows=merged.map((c,i)=>{
   const n=start+i+1,title=c.title||('Chương '+n);
   return {post_id:editing,chapter_number:n,title:'Chapter '+n+': '+title,slug:'chapter-'+n+'-'+slugify(title).slice(0,80),content:c.content,status:'published',published_at:new Date().toISOString(),sort_order:current.length+i,created_by:userId};
  });
  const {data,error}=await db.from('post_chapters').insert(rows).select('*');
  if(error)throw error;
  const {error:postError}=await db.from('posts').update({post_type:'chapter',updated_at:new Date().toISOString()}).eq('id',editing);
  if(postError){await db.from('post_chapters').delete().in('id',(data||[]).map(x=>x.id));throw postError}
  editorChapters=[...editorChapters,...(data||[])];
  window.postDraft.post_type='chapter';window.postDraft.content_mode='chapter';
  $('#normalMode').classList.remove('active');$('#chapterMode').classList.add('active');$('#chapterManager').classList.remove('hidden');
  renderChapterManager();panelQuickChapterSuccess();
  toast('Đã chuyển '+(data||[]).length+' chương được chọn. Các tiêu đề bỏ chọn đã được giữ trong nội dung gốc.');
 }catch(e){err(e)}finally{window.__orangeQuickCreateBusy=false;if(actionButton)actionButton.disabled=false;}
}
function panelQuickChapterSuccess(){
 const panel=$('#chapterAnalysis');
 if(panel)panel.innerHTML='<b>Đã chuyển nội dung thành '+editorChapters.length+' chương</b><p class="hint">Các chương đã được tự động xuất bản. Bạn có thể thêm ảnh đầu chương hoặc chỉnh sửa bất cứ lúc nào.</p>';
}
let aiChapterDrafts=[];
async function ensureDraftPostForAI(){
 if(!can('Admin','Editor'))throw Error('Chỉ Admin và Editor được dùng AI phân tích chương');
 const title=$('#pTitle')?.value.trim()||'';
 if(!title)throw Error('Hãy nhập tiêu đề truyện trước khi phân tích');
 const slug=$('#pSlug')?.value.trim().toLowerCase()||slugify(title);
 if(!slug||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error('Slug chưa hợp lệ. Hãy chỉnh lại đường dẫn truyện.');
 const checkQuery=db.from('posts').select('id').eq('slug',slug);
 const duplicate=editing?await checkQuery.neq('id',editing).maybeSingle():await checkQuery.maybeSingle();
 if(duplicate.error)throw duplicate.error;
 if(duplicate.data)throw Error('Slug này đã được sử dụng. Hãy đổi slug trước khi phân tích.');
 const imageUrl=$('#pImage')?.value.trim()||null;if(imageUrl&&!/^https?:\/\//i.test(imageUrl))throw Error('URL ảnh không hợp lệ');const payload={title,slug,category:$('#pCategory')?.value||null,content:clean($('#pContent')?.innerHTML||''),lang,post_type:editing?(window.postDraft?.post_type||'post'):'chapter',status:$('#pStatus')?.value||'draft',intro_content:$('#pIntro')?.value||'',audio_youtube_url:$('#pAudio')?.value.trim()||null,skip_intro:!!$('#pSkipIntro')?.checked,image_url:imageUrl,seo_title:$('#pSeo')?.value.trim()||null,seo_description:$('#pDesc')?.value.trim()||null,featured:!!$('#pFeatured')?.checked,updated_at:new Date().toISOString()};
 if(can('Author')&&!can('Admin','Editor'))payload.status='draft';
 if(editing){
  const {error}=await db.from('posts').update(payload).eq('id',editing);if(error)throw error;
 }else{
  const {data,error}=await db.from('posts').insert({...payload,created_by:session.user.id}).select('id').single();
  if(error)throw error;editing=data.id;
  window.postDraft={...(window.postDraft||{}),...payload,id:editing};
  editorChapters=[];
  $('#autosaveState').textContent='Đã tự lưu bản nháp';
  toast('Đã tự tạo bản nháp truyện. Không cần lưu thủ công trước khi phân tích.');
 }
 if($('#pSlug'))$('#pSlug').value=slug;
 return {title,slug};
}
async function analyzeChaptersAI(){
 if(window.__orangeAIAnalyzeBusy)return toast('AI đang phân tích, vui lòng chờ.');window.__orangeAIAnalyzeBusy=true;
 const source=$('#pContent')?.innerText?.trim()||'',title=$('#pTitle')?.value||'';
 if(!source)return toast('Hãy nhập hoặc dán nội dung truyện trước khi phân tích');
 if(source.length>60000)return toast('Nội dung quá dài. Hãy chia nhỏ dưới 60.000 ký tự mỗi lần phân tích.');
 const panel=$('#chapterAnalysis');panel.classList.remove('hidden');panel.innerHTML='<p class="hint">Đang lưu bản nháp và phân tích chương bằng AI…</p>';
 try{
  await ensureDraftPostForAI();
  panel.innerHTML='<p class="hint">AI đang nhận diện ranh giới chương. Vui lòng chờ…</p>';
  const {data,error}=await db.functions.invoke('chapter-analyzer',{body:{content:source,title}});
  if(error)throw error;if(!Array.isArray(data?.chapters))throw Error(data?.error||'AI không trả về danh sách chương');
  aiChapterDrafts=data.chapters;
  const warnings=(data.warnings||[]).map(x=>'<li>'+esc(x)+'</li>').join('');
  panel.innerHTML='<div class="ai-chapter-result"><div class="row between"><b>AI nhận diện '+aiChapterDrafts.length+' chương</b><span class="pill">GPT-4o mini</span></div><p>'+esc(data.explanation||'Kiểm tra nội dung từng chương trước khi lưu.')+'</p>'+(warnings?'<b>Lưu ý</b><ul>'+warnings+'</ul>':'')+(aiChapterDrafts.length?aiChapterDrafts.map((c,i)=>'<details class="ai-chapter-item" open><summary><b>Chapter '+esc(c.chapter_number)+': '+esc(c.title)+'</b><span class="hint"> · '+String(c.content||'').length.toLocaleString('vi-VN')+' ký tự</span></summary><label>TIÊU ĐỀ</label><input id="aiChapterTitle-'+i+'" value="'+esc(c.title)+'"><label>NỘI DUNG</label><textarea id="aiChapterContent-'+i+'" rows="8">'+esc(c.content)+'</textarea></details>').join(''):'<p>Không tìm thấy ranh giới chương rõ ràng. Bạn có thể dùng phân tích nhanh hoặc chia nội dung thành phần nhỏ hơn.</p>')+(aiChapterDrafts.length?'<div class="row between" style="margin-top:14px"><span class="hint">Chương AI chưa lưu · bản nháp truyện đã tự lưu</span><button class="primary" onclick="saveAIChapters()">＋ Lưu tất cả chương vào truyện</button></div>':'')+'</div>';
 }catch(e){panel.innerHTML='<p class="hint">Không thể phân tích: '+esc(e.message||'Lỗi AI')+'</p>';err(e)}finally{window.__orangeAIAnalyzeBusy=false;}
}
async function saveAIChapters(){
 if(window.__orangeAISaveBusy)return toast('Đang lưu chương AI, vui lòng chờ.');window.__orangeAISaveBusy=true;
 if(!editing)return toast('Hãy phân tích AI để CMS tự tạo bản nháp trước khi lưu chương.');
 if(!aiChapterDrafts.length)return toast('Không có chương để lưu');
 if(!confirm('Lưu '+aiChapterDrafts.length+' chương AI vào truyện này? Chương hiện có sẽ được giữ nguyên.'))return;
 const start=editorChapters.reduce((m,c)=>Math.max(m,Number(c.chapter_number)||0),0);
 const rows=aiChapterDrafts.map((c,i)=>{const n=start+i+1,title=$('#aiChapterTitle-'+i)?.value.trim()||c.title||('Chương '+n),content=$('#aiChapterContent-'+i)?.value??c.content??'';return {post_id:editing,chapter_number:n,title:'Chapter '+n+' - '+title,slug:'chapter-'+n+'-'+slugify(title).slice(0,80),content,status:'draft',sort_order:editorChapters.length+i,created_by:session.user.id}});
 try{const {data:dupes,error:dupeError}=await db.from('post_chapters').select('slug').eq('post_id',editing).in('slug',rows.map(r=>r.slug));if(dupeError)throw dupeError;const existingSlugs=new Set((dupes||[]).map(x=>x.slug));const safeRows=rows.filter(r=>!existingSlugs.has(r.slug));if(!safeRows.length)throw Error('Các chương này đã tồn tại; CMS không tạo bản trùng.');const {data,error}=await db.from('post_chapters').insert(safeRows).select('*');if(error)throw error;editorChapters=[...editorChapters,...(data||[])];setPostType('chapter');const parentUpdate=await db.from('posts').update({post_type:'chapter',updated_at:new Date().toISOString()}).eq('id',editing);if(parentUpdate.error)throw parentUpdate.error;window.postDraft.post_type='chapter';window.postDraft.content_mode='chapter';renderChapterManager();toast('Đã lưu '+(data||[]).length+' chương. Tất cả ở trạng thái bản nháp.');aiChapterDrafts=[];$('#chapterAnalysis').innerHTML='<p class="hint">Đã lưu các chương AI. Hãy mở từng chương để rà soát trước khi xuất bản.</p>'}
 catch(e){err(e)}finally{window.__orangeAISaveBusy=false;}
}

function schedulePostAutosave(){clearTimeout(autoSaveTimer);if(!editing)return;$('#autosaveState').textContent='Có thay đổi chưa lưu';autoSaveTimer=setTimeout(()=>savePost(true),30000)}
async function savePost(silent=false){try{if(!can('Admin','Editor','Author'))throw Error('Không có quyền lưu bài viết');let title=$('#pTitle').value.trim(),slug=$('#pSlug').value.trim().toLowerCase(),status=$('#pStatus').value;if(!title)throw Error('Vui lòng nhập tiêu đề');if(!slug||!slugManuallyEdited){slug=slugify(title);$('#pSlug').value=slug}if(!slug)throw Error('Không thể tạo URL từ tiêu đề. Hãy nhập tiêu đề có chữ hoặc số.');if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error('Slug chỉ gồm chữ thường, số và dấu gạch ngang');if(can('Author')&&!can('Admin','Editor')&&status!=='draft')throw Error('Author chỉ được lưu bản nháp');let slugQuery=db.from('posts').select('id').eq('slug',slug);if(editing)slugQuery=slugQuery.neq('id',editing);const slugCheck=await slugQuery.maybeSingle();if(slugCheck.error)throw slugCheck.error;if(slugCheck.data)throw Error('URL này đã được sử dụng. Hãy đổi slug khác.');let d=window.postDraft;d.aliases=Array.isArray(d.aliases)?d.aliases:[];if(editing){const previous=P.find(x=>x.id===editing)?.slug;if(previous&&previous!==slug&&!d.aliases.includes(previous))d.aliases.push(previous)}d.translations=d.translations||{};d.translations[lang]={title,content:clean($('#pContent').innerHTML)};let img=$('#pImage').value.trim();if(img&&!/^https?:\/\//i.test(img))throw Error('URL ảnh không hợp lệ');if(status==='published'&&!img)throw Error('Chưa thể xuất bản: hãy tải lên hoặc chọn ẢNH ĐẠI DIỆN để link Facebook có ảnh bìa.');let payload={title,slug,category:$('#pCategory').value||null,status,content:clean($('#pContent').innerHTML),lang,post_type:window.postDraft?.post_type||'post',intro_content:$('#pIntro')?.value||'',audio_youtube_url:$('#pAudio')?.value.trim()||null,skip_intro:!!$('#pSkipIntro')?.checked,aliases:d.aliases||[],translations:d.translations,image_url:img||null,seo_title:$('#pSeo').value.trim()||null,seo_description:$('#pDesc').value.trim()||null,published_at:status==='published'?($('#pDate').value?new Date($('#pDate').value).toISOString():new Date().toISOString()):null,featured:!!$('#pFeatured')?.checked,scheduled_at:$('#pSchedule')?.value?new Date($('#pSchedule').value).toISOString():null,updated_at:new Date().toISOString()};let q=editing?db.from('posts').update(payload).eq('id',editing):db.from('posts').insert({...payload,created_by:session.user.id});let {error}=await q;if(error)throw error;if(!editing){let {data,error:e}=await db.from('posts').select('id').eq('slug',slug).single();if(!e&&data)editing=data.id}if(!silent){closePostEditor();await posts();toast('Đã lưu bài viết lên Supabase')}else $('#autosaveState').textContent='Đã tự lưu '+new Date().toLocaleTimeString('vi-VN')}catch(e){if(silent)$('#autosaveState').textContent='Tự lưu thất bại: '+e.message;else err(e)}}
async function trashPost(id){if(!confirm('Chuyển bài viết vào thùng rác?'))return;try{let {error}=await db.from('posts').update({status:'trash'}).eq('id',id);if(error)throw error;await posts()}catch(e){err(e)}}
async function restorePost(id){try{let {error}=await db.from('posts').update({status:'draft'}).eq('id',id);if(error)throw error;await posts()}catch(e){err(e)}}
async function duplicatePost(id){let p=P.find(x=>x.id===id);if(!p)return;try{let x={...p,id:undefined,title:p.title+' (Bản sao)',slug:p.slug+'-copy-'+Date.now().toString().slice(-4),status:'draft',views:0,published_at:null,created_by:session.user.id};delete x.id;let {error}=await db.from('posts').insert(x);if(error)throw error;await posts();toast('Đã nhân bản bài viết')}catch(e){err(e)}}
function openReaderPost(id){const p=P.find(x=>x.id===id);if(!p)return;if(p.status!=='published'){previewPost(id);return}const base=(cfg.READER_SITE_URL||'https://orange030901.github.io/WebOrangeStories/').replace(/\/$/,'');window.open(base+'/story.html?slug='+encodeURIComponent(p.slug),'_blank','noopener,noreferrer')}
function previewPost(id){let p=P.find(x=>x.id===id);if(!p)return;$('#modalBody').innerHTML='<h2>'+esc(p.title)+'</h2><p class="hint">/'+esc(p.slug)+' · '+esc(p.status)+'</p>'+(p.image_url?'<img src="'+esc(p.image_url)+'" style="max-width:100%;max-height:220px">':'')+'<article class="preview-content">'+clean(p.content)+'</article>';$('#modalBox').style.width='min(1000px,95vw)';openModal()}
async function categories(){
 if(!can('Admin','Editor'))throw Error('Chỉ Admin và Editor được quản lý danh mục');
 await loadC();
 const rows=C.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.slug)}</td><td>${esc(c.scope)}</td><td><button class="outline smallbtn" onclick="editCat('${c.id}')">Sửa</button> ${can('Admin')?`<button class="danger smallbtn" onclick="delCat('${c.id}')">Xóa</button>`:''}</td></tr>`).join('');
 $('#content').innerHTML=`<div class="row between"><div><h1>Danh mục</h1><p class="sub">Lưu trong Supabase.</p></div><button class="primary" onclick="editCat()">＋ Danh mục mới</button></div><div class="table-wrap"><table><thead><tr><th>TÊN</th><th>SLUG</th><th>PHẠM VI</th><th>HÀNH ĐỘNG</th></tr></thead><tbody>${rows||'<tr><td colspan="4">Chưa có danh mục.</td></tr>'}</tbody></table></div>`;
}
function editCat(id){if(!can('Admin','Editor'))return toast('Chỉ Admin và Editor được sửa danh mục');let c=C.find(x=>x.id===id)||{name:'',slug:'',scope:'Global'};$('#modalBody').innerHTML='<h2>Danh mục</h2><label>Tên</label><input id="cName" value="'+esc(c.name)+'"><label>Slug</label><input id="cSlug" value="'+esc(c.slug)+'"><label>Phạm vi</label><select id="cScope"><option>Global</option><option '+(c.scope==='Tenant'?'selected':'')+'>Tenant</option></select><button class="primary" onclick="saveCat(\''+(id||'')+'\')">Lưu</button>';openModal()}
async function saveCat(id){try{if(!can('Admin','Editor'))throw Error('Không có quyền sửa danh mục');let name=$('#cName').value.trim(),slug=$('#cSlug').value.trim()||name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(!name||!slug)return toast('Nhập tên và slug');let q=id?db.from('categories').update({name,slug,scope:$('#cScope').value}).eq('id',id):db.from('categories').insert({name,slug,scope:$('#cScope').value});let {error}=await q;if(error)throw error;closeModal();await render()}catch(e){err(e)}}
async function delCat(id){if(!confirm('Xóa danh mục?'))return;try{let {error}=await db.from('categories').delete().eq('id',id);if(error)throw error;await render()}catch(e){err(e)}}
let mediaPage=0;const mediaPageSize=60;
async function media(){
 const {data,error}=await db.storage.from('cms-media').list('',{limit:mediaPageSize,offset:mediaPage*mediaPageSize,sortBy:{column:'created_at',order:'desc'}});
 if(error)throw error;
 const files=data||[];
 const rows=files.map(f=>{const u=db.storage.from('cms-media').getPublicUrl(f.name).data.publicUrl;return '<div class="media-item"><img loading="lazy" decoding="async" src="'+esc(u)+'" alt="'+esc(f.name)+'"><div>'+esc(f.name)+'</div>'+(can('Admin','Editor')?'<button class="danger smallbtn" onclick="delMedia(\''+esc(f.name)+'\')">Xóa</button>':'')+'</div>'}).join('');
 $('#content').innerHTML='<div class="row between"><div><h1>Thư viện phương tiện</h1><p class="sub">Supabase Storage · tải theo trang, lazy-load ảnh.</p></div>'+(can('Admin','Editor')?'<label class="primary" style="cursor:pointer">＋ Tải ảnh<input id="mediaFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden></label>':'')+'</div><div class="grid media-grid">'+(rows||'<p>Không còn ảnh trong trang này.</p>')+'</div><div class="pagination"><button class="outline smallbtn" '+(mediaPage===0?'disabled':'')+' onclick="changeMediaPage(-1)">← Trước</button><span class="hint">Trang '+(mediaPage+1)+'</span><button class="outline smallbtn" '+(files.length<mediaPageSize?'disabled':'')+' onclick="changeMediaPage(1)">Sau →</button></div>';
 if($('#mediaFile'))$('#mediaFile').onchange=uploadMedia;
}
function changeMediaPage(delta){mediaPage=Math.max(0,mediaPage+delta);media();}

async function uploadMedia(e){try{for(let f of e.target.files){if(f.size>5*1024*1024||!/^image\/(jpeg|png|webp|gif)$/.test(f.type))throw Error('Chỉ nhận JPG/PNG/WEBP/GIF tối đa 5MB');let path=session.user.id+'-'+crypto.randomUUID()+'-'+f.name.replace(/[^a-zA-Z0-9._-]/g,'_');let {error}=await db.storage.from('cms-media').upload(path,f,{contentType:f.type,upsert:false});if(error)throw error}mediaPage=0;await render();toast('Đã tải ảnh lên')}catch(e){err(e)}}
async function delMedia(n){if(!confirm('Xóa ảnh?'))return;try{let {error}=await db.storage.from('cms-media').remove([n]);if(error)throw error;await render()}catch(e){err(e)}}
async function users(){if(!can('Admin'))throw Error('Chỉ Admin được quản lý vai trò');let {data,error}=await db.from('profiles').select('id,display_name,role,created_at').order('created_at',{ascending:false});if(error)throw error;$('#content').innerHTML='<h1>Người dùng & vai trò</h1><p class="sub">Tạo user trong Supabase Authentication → Users. Trang này chỉ cấp role cho tài khoản đã tồn tại.</p><div class="table-wrap"><table><thead><tr><th>USER ID</th><th>TÊN</th><th>ROLE</th><th>THAO TÁC</th></tr></thead><tbody>'+(data||[]).map(u=>'<tr><td><code>'+esc(u.id)+'</code></td><td>'+esc(u.display_name)+'</td><td><select id="r-'+u.id+'">'+roles.map(r=>'<option '+(u.role===r?'selected':'')+'>'+r+'</option>').join('')+'</select></td><td><button class="primary smallbtn" onclick="setRole(\''+u.id+'\')">Lưu</button></td></tr>').join('')+'</tbody></table></div>'}
async function setRole(id){if(!can('Admin'))return;let role=$('#r-'+id).value;if(id===session.user.id&&role!=='Admin')return toast('Không tự hạ quyền Admin hiện tại');try{let {error}=await db.from('profiles').update({role}).eq('id',id);if(error)throw error;toast('Đã cập nhật role');await users()}catch(e){err(e)}}
async function ads(){
 if(!can('Admin'))throw Error('Chỉ Admin được quản lý quảng cáo');
 const [{data,error},{data:metrics,error:metricError}]=await Promise.all([
  db.from('ad_slots').select('*').order('slot_key'),
  db.rpc('cms_ad_event_summary',{p_since:new Date(Date.now()-30*86400000).toISOString()})
 ]);
 if(error)throw error;if(metricError)console.warn('Không tải được thống kê quảng cáo:',metricError);
 const slots=data||[],bySlot=Object.fromEntries((metrics||[]).map(x=>[x.slot_key,x]));
 const metricRows=slots.map(s=>{const m=bySlot[s.slot_key]||{},requested=Number(m.requested||0),loaded=Number(m.loaded||0),scriptLoaded=Number(m.script_loaded||0),viewable=Number(m.viewable||0);return '<tr><td>'+esc(s.label)+'</td><td>'+requested+'</td><td>'+loaded+'</td><td>'+scriptLoaded+'</td><td>'+viewable+'</td><td>'+Number(m.empty||0)+'</td><td>'+Number(m.errors||0)+'</td><td>'+(loaded?Math.round(viewable/loaded*100):0)+'%</td></tr>'}).join('');
 const configured=slots.filter(x=>x.enabled&&String(x.ad_code||'').trim()).length;
 const metricsHtml='<div class="panel"><h3>Thống kê kỹ thuật quảng cáo — 30 ngày gần nhất</h3><p class="hint">Viewable là sự kiện CMS đo được (ít nhất 50% vùng khung trong màn hình khoảng 1 giây), không thay thế impression chính thức Adsterra.</p><div class="table-wrap"><table><thead><tr><th>Vị trí</th><th>Yêu cầu</th><th>Creative tải xong</th><th>Script nạp</th><th>Viewable</th><th>Trống</th><th>Lỗi</th><th>Viewable / creative tải</th></tr></thead><tbody>'+metricRows+'</tbody></table></div></div>';
 $('#content').innerHTML='<h1>Quản lý quảng cáo</h1><p class="sub">Giữ nguyên 9 slot Adsterra. Hiện có '+configured+'/9 vị trí bật và có mã.</p><div class="panel"><p><b>Bố trí 9 vị trí:</b> home_top 728×90 trên trang chủ (tự co theo chiều rộng màn hình); home_inline Native Banner sau 4–6 truyện; home_bottom Popunder sau thao tác mở thẻ truyện; story_top 160×300 đầu chương; story_inline 468×60 sau khoảng 30% nội dung; story_bottom 300×250 sau khoảng 68% nội dung; story_sidebar_160 160×600 ở cột phải desktop và trong luồng đọc trên mobile; chapter_six Direct Link có nhãn ở chương 6; chapter_unlock Social Bar sau thao tác mở khóa/Next.</p><p><b>Nguyên tắc:</b> Không che nội dung, không ép nhấp quảng cáo để mở khóa, không tự chuyển hướng. Mỗi vị trí dùng đúng mã riêng. Khung rỗng/lỗi tự ẩn.</p><p><b>Định dạng và số liệu:</b> Banner iframe theo dõi sự kiện load; Native Banner theo dõi creative trong container; Direct Link kiểm tra liên kết hiển thị; Social Bar/Popunder chỉ ghi nhận script nạp, không gọi đó là impression.</p></div>'+metricsHtml+slots.map(a=>'<div class="form-card" style="max-width:1000px;margin:16px 0"><div class="row between"><h3>'+esc(a.label)+'</h3><label><input type="checkbox" id="adEnabled-'+a.slot_key+'" '+(a.enabled?'checked':'')+'> Bật vị trí này</label></div><label>Tên vị trí</label><input id="adLabel-'+a.slot_key+'" value="'+esc(a.label)+'"><label>Chiều cao khung (px)</label><input type="number" min="50" max="1200" id="adHeight-'+a.slot_key+'" value="'+Number(a.height_px||120)+'"><label>Mã quảng cáo HTML / JavaScript</label><textarea id="adCode-'+a.slot_key+'" rows="7" spellcheck="false" style="width:100%;font-family:monospace">'+esc(a.ad_code||'')+'</textarea><p class="hint">Mã chạy trên website khi vị trí được bật. Không xóa mã nếu chỉ muốn tạm ẩn vị trí.</p><button class="primary" onclick="saveAdSlot(\''+a.slot_key+'\')">Lưu vị trí quảng cáo</button></div>').join('');
}
async function saveAdSlot(key){
 if(!can('Admin'))return toast('Chỉ Admin được quản lý quảng cáo');
 const label=$('#adLabel-'+key).value.trim(),height=Number($('#adHeight-'+key).value),ad_code=$('#adCode-'+key).value,enabled=$('#adEnabled-'+key).checked;
 if(!label)return toast('Nhập tên vị trí quảng cáo');if(!Number.isInteger(height)||height<50||height>1200)return toast('Chiều cao phải từ 50 đến 1200 px');
 const {error}=await db.from('ad_slots').update({label,height_px:height,ad_code,enabled,updated_at:new Date().toISOString()}).eq('slot_key',key);if(error)return err(error);toast('Đã lưu vị trí quảng cáo');
}
async function settings(){if(!can('Admin'))throw Error('Chỉ Admin');let {data,error}=await db.from('cms_settings').select('settings').eq('id',1).maybeSingle();if(error)throw error;S=data?.settings||{};$('#content').innerHTML='<h1>Cài đặt chung</h1><div class="form-card" style="max-width:800px"><label>Chế độ quảng cáo</label><input id="sAds" value="'+esc(S.ads||'')+'"><label>Ẩn quảng cáo ở quốc gia</label><input id="sCountries" value="'+esc(S.hiddenCountries||'')+'"><label>Analytics ID</label><input id="sAnalytics" value="'+esc(S.analytics||'')+'"><label>Favicon URL</label><input id="sFavicon" value="'+esc(S.favicon||'')+'"><button class="primary" style="margin-top:18px" onclick="saveSettings()">Lưu</button></div>'}
async function saveSettings(){try{let settings={...S,ads:$('#sAds').value,hiddenCountries:$('#sCountries').value,analytics:$('#sAnalytics').value,favicon:$('#sFavicon').value};let {error}=await db.from('cms_settings').upsert({id:1,settings,updated_at:new Date().toISOString()});if(error)throw error;toast('Đã lưu Supabase')}catch(e){err(e)}}
function password(){$('#content').innerHTML='<h1>Đổi mật khẩu</h1><div class="form-card" style="max-width:550px"><label>Mật khẩu mới</label><input id="newPass" type="password"><label>Xác nhận</label><input id="confirmPass" type="password"><button class="primary" style="margin-top:18px" onclick="changePass()">Cập nhật</button></div>'}
async function changePass(){let a=$('#newPass').value,b=$('#confirmPass').value;if(a.length<8)return toast('Tối thiểu 8 ký tự');if(a!==b)return toast('Mật khẩu không khớp');try{let {error}=await db.auth.updateUser({password:a});if(error)throw error;toast('Đã đổi mật khẩu')}catch(e){err(e)}}
$('#exportBtn').onclick=async()=>{try{let [p,c]=await Promise.all([db.from('posts').select('*'),db.from('categories').select('*')]);if(p.error)throw p.error;if(c.error)throw c.error;let a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify({exportedAt:new Date().toISOString(),posts:p.data,categories:c.data},null,2)],{type:'application/json'}));a.href=u;a.download='orangestories-backup.json';a.click();URL.revokeObjectURL(u)}catch(e){err(e)}};
if(db)(async()=>{try{let {data:{session:s},error}=await db.auth.getSession();if(error)throw error;session=s;if(s){await getProfile();appView()}}catch(e){loginView('Không khôi phục được phiên: '+e.message)}})();else loginView('Không tải được Supabase SDK hoặc cấu hình. Hãy tải lại trang.');

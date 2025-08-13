(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  // Storage keys
  const SK = {
    PROFILE: 'fl_profile_v1',
    POSTS: 'fl_posts_v1',
    LIKES: 'fl_likes_v1',
    COMMENTS: 'fl_comments_v1',
    THEME: 'fl_theme_v1',
    CHATS: 'fl_chats_v1',
    NOTIFS: 'fl_notifs_v1'
  };

  // Seed data
  const defaultProfile = {
    name: 'You',
    bio: 'Front-end only demo profile. Click Edit Profile to personalize.',
    avatar: 'assets/default-avatar.svg'
  };

  const defaultFriends = [
    { id:'anna', name: 'Anna Lee', avatar: 'assets/user1.svg' },
    { id:'mike', name: 'Mike Chen', avatar: 'assets/user2.svg' },
    { id:'sara', name: 'Sara Khan', avatar: 'assets/user3.svg' },
    { id:'tom',  name: 'Tom Ito',  avatar: 'assets/user4.svg' }
  ];

  const defaultTrends = ['#FrontendOnly', '#NoBackend', '#VanillaJS', '#WebDev', '#DemoApp'];

  // Utilities
  const uid = () => Math.random().toString(36).slice(2);
  const now = () => new Date().toISOString();
  const timeAgo = (iso) => {
    const diff = (Date.now() - new Date(iso).getTime())/1000;
    if (diff < 60) return `${Math.floor(diff)}s ago`;
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    return `${Math.floor(diff/86400)}d ago`;
  };

  const store = {
    get: (k,fall) => JSON.parse(localStorage.getItem(k) || JSON.stringify(fall)),
    set: (k,v) => localStorage.setItem(k, JSON.stringify(v)),
    remove: (k) => localStorage.removeItem(k)
  };

  // THEME
  function setTheme(t){ document.body.dataset.theme = t; }
  function initTheme(){
    const t = store.get(SK.THEME, 'dark');
    setTheme(t);
    $('#themeBtn').onclick = () => {
      const nxt = (document.body.dataset.theme || 'dark') === 'dark' ? 'light' : 'dark';
      store.set(SK.THEME, nxt);
      setTheme(nxt);
    };
  }

  // PROFILE
  function getProfile(){ return store.get(SK.PROFILE, defaultProfile); }
  function saveProfile(p){ store.set(SK.PROFILE, p); renderProfileCard(); }

  function renderProfileCard(){
    const p = getProfile();
    $('#profileAvatar').src = p.avatar || 'assets/default-avatar.svg';
    $('#meAvatar').src = p.avatar || 'assets/default-avatar.svg';
    $('#profileName').textContent = p.name || 'You';
    $('#profileBio').textContent = p.bio || '';
  }

  function initProfileEditor(){
    const p = getProfile();
    $('#editName').value = p.name;
    $('#editBio').value = p.bio;
    $('#previewName').textContent = p.name;
    $('#previewBio').textContent = p.bio;
    $('#previewAvatar').src = p.avatar || 'assets/default-avatar.svg';

    $('#editName').addEventListener('input', e => { $('#previewName').textContent = e.target.value || 'You'; });
    $('#editBio').addEventListener('input', e => { $('#previewBio').textContent = e.target.value; });
    $('#editAvatar').addEventListener('change', async e => {
      const file = e.target.files[0];
      if(!file) return;
      const url = await fileToDataURL(file);
      $('#previewAvatar').src = url;
    });
    $('#saveProfile').onclick = () => {
      const name = $('#editName').value.trim() || 'You';
      const bio = $('#editBio').value.trim();
      const previewSrc = $('#previewAvatar').src;
      saveProfile({ name, bio, avatar: previewSrc });
      alert('Profile saved!');
    };
  }

  function fileToDataURL(file){
    return new Promise((resolve,reject)=>{
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  // POSTS
  function getPosts(){ return store.get(SK.POSTS, seedPosts()); }
  function savePosts(p){ store.set(SK.POSTS, p); }
  function seedPosts(){
    const p = getProfile();
    const demo = [
      { id: uid(), author: {name:'Anna Lee', avatar:'assets/user1.svg'}, text:'Loving this frontend-only clone!', image:null, time: now(), likes:0, comments:[] },
      { id: uid(), author: {name:'Mike Chen', avatar:'assets/user2.svg'}, text:'Try posting a photo—no backend needed, it uses localStorage.', image:null, time: now(), likes:2, comments:[{id:uid(), author:getProfile(), text:'Nice!', time:now()}] },
      { id: uid(), author: p, text:'Hello everyone 👋', image:null, time: now(), likes:1, comments:[] }
    ];
    store.set(SK.POSTS, demo);
    return demo;
  }

  function renderFeed(filter=''){
    const wrap = $('#feed');
    wrap.innerHTML = '';
    const posts = getPosts().slice().sort((a,b)=> new Date(b.time)-new Date(a.time));
    const q = filter.trim().toLowerCase();
    const toShow = posts.filter(post => !q || post.text.toLowerCase().includes(q) || post.author.name.toLowerCase().includes(q));
    toShow.forEach((post, idx) => {
      wrap.appendChild(renderPost(post));
    });
    // My posts in profile tab
    const myWrap = $('#myPosts');
    if (myWrap) {
      myWrap.innerHTML = '';
      const me = getProfile().name;
      posts.filter(p => p.author.name === me).forEach(p => myWrap.appendChild(renderPost(p, true)));
    }
  }

  function renderPost(post, isProfile=false){
    const tpl = $('#postTpl').content.firstElementChild.cloneNode(true);
    tpl.dataset.id = post.id;
    tpl.querySelector('.author').textContent = post.author.name;
    tpl.querySelector('.author-avatar').src = post.author.avatar || 'assets/default-avatar.svg';
    tpl.querySelector('.time').textContent = timeAgo(post.time);
    tpl.querySelector('.content').textContent = post.text || '';
    if (post.image){
      const img = tpl.querySelector('.post-img');
      img.src = post.image;
      img.style.display = 'block';
    }
    const likeBtn = tpl.querySelector('.like-btn .count');
    likeBtn.textContent = String(post.likes || 0);

    // Delete button (only for own posts)
    const canDelete = post.author.name === getProfile().name;
    tpl.querySelector('.post-delete').style.display = canDelete ? 'inline-block' : 'none';
    tpl.querySelector('.post-delete').onclick = () => {
      if (confirm('Delete this post?')){
        const posts = getPosts().filter(p => p.id !== post.id);
        savePosts(posts);
        renderFeed($('#searchInput').value);
      }
    };

    // Like
    tpl.querySelector('.like-btn').onclick = () => {
      const posts = getPosts();
      const p = posts.find(p => p.id === post.id);
      p.likes = (p.likes || 0) + 1;
      savePosts(posts);
      renderFeed($('#searchInput').value);
      pushNotif(`${getProfile().name} liked a post.`);
    };

    // Comments
    const commentsWrap = tpl.querySelector('.comments');
    (post.comments || []).forEach(c => commentsWrap.appendChild(renderComment(c)));
    const input = tpl.querySelector('.comment-input');
    const sendBtn = tpl.querySelector('.send-comment');
    sendBtn.onclick = () => {
      const text = input.value.trim();
      if(!text) return;
      const posts = getPosts();
      const p = posts.find(p => p.id === post.id);
      const comment = { id: uid(), author: getProfile(), text, time: now() };
      p.comments = p.comments || [];
      p.comments.push(comment);
      savePosts(posts);
      input.value = '';
      renderFeed($('#searchInput').value);
      pushNotif(`${getProfile().name} commented on a post.`);
    };

    return tpl;
  }

  function renderComment(c){
    const row = document.createElement('div');
    row.className = 'comment';
    const img = document.createElement('img');
    img.className = 'avatar';
    img.src = c.author.avatar || 'assets/default-avatar.svg';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = `<strong>${c.author.name}</strong><br>${c.text}`;
    row.appendChild(img); row.appendChild(bubble);
    return row;
  }

  function createPost(){
    const text = $('#postText').value.trim();
    const file = $('#postImage').files[0];
    if (!text && !file){ alert('Write something or add a photo.'); return; }
    const p = getProfile();
    const doSave = (imgData) => {
      const posts = getPosts();
      posts.push({ id: uid(), author: p, text, image: imgData || null, time: now(), likes:0, comments:[] });
      savePosts(posts);
      $('#postText').value = '';
      $('#postImage').value = '';
      renderFeed($('#searchInput').value);
    };
    if (file){
      fileToDataURL(file).then(doSave);
    } else {
      doSave(null);
    }
  }

  // FRIENDS & REQUESTS (mock)
  function renderFriends(){
    const list = $('#friendsList');
    list.innerHTML = '';
    defaultFriends.forEach(f => {
      const row = document.createElement('div');
      row.className = 'inline';
      row.innerHTML = `<img class="avatar small" src="${f.avatar}"/><div><strong>${f.name}</strong><div class="muted">@${f.id}</div></div>`;
      list.appendChild(row);
    });
    const req = $('#requestsList');
    req.innerHTML = '';
    ['alex','nina'].forEach(n => {
      const row = document.createElement('div');
      row.className = 'inline';
      row.innerHTML = `<img class="avatar small" src="assets/user_req.svg"/><div><strong>${n[0].toUpperCase()+n.slice(1)}</strong><div class="muted">Wants to connect</div></div><button class="primary">Confirm</button>`;
      req.appendChild(row);
    });
  }

  // SUGGESTIONS & TRENDS
  function renderSuggestions(){
    const wrap = $('#suggestions'); wrap.innerHTML = '';
    defaultFriends.forEach(f => {
      const row = document.createElement('div');
      row.className = 'inline';
      row.innerHTML = `<img class="avatar small" src="${f.avatar}"/><div><strong>${f.name}</strong><div class="muted">@${f.id}</div></div><button class="icon-btn">Add</button>`;
      wrap.appendChild(row);
    });
  }
  function renderTrends(){
    const ul = $('#trends'); ul.innerHTML = '';
    defaultTrends.forEach(t => {
      const li = document.createElement('li');
      li.textContent = t; ul.appendChild(li);
    });
  }

  // SEARCH
  function initSearch(){
    $('#searchInput').addEventListener('input', e => {
      renderFeed(e.target.value);
    });
  }

  // NOTIFICATIONS
  function getNotifs(){ return store.get(SK.NOTIFS, []); }
  function pushNotif(text){
    const arr = getNotifs();
    arr.unshift({ id: uid(), text, time: now() });
    store.set(SK.NOTIFS, arr.slice(0, 30));
    renderNotifs();
  }
  function renderNotifs(){
    const wrap = $('#notifList');
    if(!wrap) return;
    wrap.innerHTML = '';
    getNotifs().forEach(n => {
      const row = document.createElement('div');
      row.className = 'inline';
      row.innerHTML = `<div>🔔 ${n.text}</div><div class="muted" style="margin-left:auto">${timeAgo(n.time)}</div>`;
      wrap.appendChild(row);
    });
  }

  // CHATS (local only, simple)
  function getChats(){ return store.get(SK.CHATS, seedChats()); }
  function seedChats(){
    const chats = {
      with: defaultFriends[0],
      list: [
        { id: uid(), who:'them', text:'Hey there! Try sending me a message.', time: now() },
      ]
    };
    store.set(SK.CHATS, chats);
    return chats;
  }
  function renderChats(){
    const chats = getChats();
    const list = $('#chatList'); list.innerHTML = '';
    [defaultFriends[0]].forEach(u => {
      const row = document.createElement('div');
      row.className = 'inline';
      row.innerHTML = `<img class="avatar small" src="${u.avatar}"/><div><strong>${u.name}</strong><div class="muted">@${u.id}</div></div>`;
      list.appendChild(row);
    });
    const win = $('#chatWindow'); win.innerHTML = '';
    chats.list.forEach(m => {
      const b = document.createElement('div');
      b.className = 'chat-bubble ' + (m.who==='me'?'me':'them');
      b.textContent = m.text;
      win.appendChild(b);
    });
    win.scrollTop = win.scrollHeight;
  }
  function sendChat(){
    const input = $('#chatInput');
    const text = input.value.trim();
    if(!text) return;
    const chats = getChats();
    chats.list.push({ id: uid(), who:'me', text, time: now() });
    store.set(SK.CHATS, chats);
    input.value = '';
    renderChats();
    setTimeout(() => {
      const c = getChats();
      c.list.push({ id: uid(), who:'them', text:'👀 Got it!', time: now() });
      store.set(SK.CHATS, c);
      renderChats();
    }, 600);
  }

  // TABS
  function switchTab(name){
    $$('.menu-item').forEach(b => b.classList.toggle('active', b.dataset.tab===name));
    $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-'+name));
    if (name==='profile') initProfileEditor();
    if (name==='friends') renderFriends();
    if (name==='notifications') renderNotifs();
    if (name==='messages') renderChats();
  }

  function initTabs(){
    $$('.menu-item').forEach(btn => btn.onclick = () => switchTab(btn.dataset.tab));
  }

  // CLEAR/RESET
  function initReset(){
    $('#clearBtn').onclick = () => {
      if (!confirm('Reset demo data?')) return;
      Object.values(SK).forEach(k => store.remove(k));
      location.reload();
    };
  }

  // COMPOSER
  function initComposer(){
    $('#postBtn').onclick = createPost;
  }

  // INIT
  function init(){
    initTheme();
    initTabs();
    initComposer();
    initSearch();
    initReset();
    renderProfileCard();
    renderFeed('');
    renderSuggestions();
    renderTrends();

    // events
    $('#chatSend').onclick = sendChat;
    $('#editProfileBtn').onclick = () => switchTab('profile');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
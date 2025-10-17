/* app.js - shared logic for demo site
   - stores data in localStorage
   - manages simple auth and book CRUD and user actions
*/

// Storage helpers
const LS = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)) || null } catch(e){ return null } },
  set(k,v){ localStorage.setItem(k, JSON.stringify(v)) },
  remove(k){ localStorage.removeItem(k) }
}

/* --- initialize sample data (once) --- */
function seedIfEmpty(){
  if(!LS.get('users')){
    const users = [
      {id:1,email:'admin@example.com',pass:'admin123',role:'admin'},
      {id:2,email:'user@example.com',pass:'user123',role:'user',favorites:[],library:[]}
    ];
    LS.set('users', users);
  }
  if(!LS.get('books')){
    const sample = [
      {id:1,title:'The Little Prince',author:'Antoine de Saint-Exupéry',desc:'A poetic tale with philosophical themes.',cover:'https://images.unsplash.com/photo-1512820790803-83ca734da794?fit=crop&w=400&q=60'},
      {id:2,title:'Atomic Habits',author:'James Clear',desc:'Practical strategies to form good habits.',cover:'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?fit=crop&w=400&q=60'}
    ];
    LS.set('books', sample);
  }
}
seedIfEmpty();

/* --- Auth helpers --- */
function findUserByEmail(email){
  const u = LS.get('users') || []; return u.find(x=>x.email===email);
}
function saveCurrentUser(user){
  LS.set('currentUser', user);
}
function getCurrentUser(){ return LS.get('currentUser') }

/* --- Common small utilities --- */
function uid(){ return Date.now() + Math.floor(Math.random()*999) }

/* --- Page-specific code --- */
document.addEventListener('DOMContentLoaded', ()=>{

  const path = location.pathname.split('/').pop();

  /* ============ index.html has no scripts (app.js loaded) ============ */

  /* ============ Admin Login ============ */
  if(path === 'admin-login.html'){
    const btn = document.getElementById('admin-login-btn');
    btn.addEventListener('click', ()=>{
      const email = document.getElementById('admin-email').value.trim();
      const pass = document.getElementById('admin-pass').value;
      const msg = document.getElementById('login-msg');
      const user = findUserByEmail(email);
      if(!user || user.pass !== pass || user.role !== 'admin'){
        msg.textContent = 'Invalid admin credentials';
        return;
      }
      saveCurrentUser({id:user.id,email:user.email,role:user.role});
      location.href = 'admin.html';
    });
  }

  /* ============ User Login ============ */
  if(path === 'user-login.html'){
    const btn = document.getElementById('user-login-btn');
    btn.addEventListener('click', ()=>{
      const email = document.getElementById('user-email').value.trim();
      const pass = document.getElementById('user-pass').value;
      const msg = document.getElementById('login-msg');
      const user = findUserByEmail(email);
      if(!user || user.pass !== pass || user.role !== 'user'){
        msg.textContent = 'Invalid user credentials';
        return;
      }
      saveCurrentUser(user);
      location.href = 'user.html';
    });
  }

  /* ============ Admin Dashboard ============ */
  if(path === 'admin.html'){
    const current = getCurrentUser();
    if(!current || current.role !== 'admin'){ location.href='admin-login.html'; return; }

    const logout = document.getElementById('logout-admin');
    logout.addEventListener('click', ()=>{ LS.remove('currentUser'); location.href='index.html' });

    const booksContainer = document.getElementById('admin-books');
    const search = document.getElementById('admin-search');

    function renderAdminBooks(filter=''){
      const books = LS.get('books') || [];
      booksContainer.innerHTML = '';
      const q = filter.toLowerCase();
      books.filter(b=> !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)).forEach(b=>{
        const div = document.createElement('div');
        div.className = 'book card';
        div.innerHTML = `
          <img src="${b.cover || 'https://via.placeholder.com/70x90?text=Book'}" alt="">
          <div class="meta">
            <h3>${escapeHtml(b.title)}</h3>
            <p class="muted">${escapeHtml(b.author)}</p>
            <p style="color:var(--muted);margin-top:6px">${escapeHtml(truncate(b.desc||'',120))}</p>
          </div>
          <div class="actions">
            <button class="btn small" data-edit="${b.id}">Edit</button>
            <button class="btn ghost small" data-rename="${b.id}">Rename</button>
            <button class="btn ghost small" data-delete="${b.id}" style="background:transparent;border:1px solid rgba(255,255,255,0.04);color:var(--danger)">Delete</button>
          </div>
        `;
        booksContainer.appendChild(div);
      });
    }

    renderAdminBooks();

    document.getElementById('add-book-btn').addEventListener('click', ()=>{
      const title = document.getElementById('b-title').value.trim();
      const author = document.getElementById('b-author').value.trim();
      const cover = document.getElementById('b-cover').value.trim();
      const desc = document.getElementById('b-desc').value.trim();
      if(!title || !author){ alert('Please enter title and author'); return; }
      const books = LS.get('books') || [];
      const newBook = {id: uid(), title, author, cover, desc};
      books.unshift(newBook);
      LS.set('books', books);
      clearAdminForm();
      renderAdminBooks();
    });

    document.getElementById('clear-form').addEventListener('click', clearAdminForm);
    function clearAdminForm(){ document.getElementById('b-title').value=''; document.getElementById('b-author').value=''; document.getElementById('b-cover').value=''; document.getElementById('b-desc').value=''; }

    // delegated actions (edit / rename / delete)
    booksContainer.addEventListener('click', (e)=>{
      const editId = e.target.getAttribute('data-edit');
      const renameId = e.target.getAttribute('data-rename');
      const delId = e.target.getAttribute('data-delete');
      if(editId) return openEditModal(editId);
      if(renameId) return renameBook(renameId);
      if(delId) return deleteBook(delId);
    });

    function renameBook(id){
      const books = LS.get('books') || [];
      const b = books.find(x=>String(x.id)===String(id));
      if(!b) return;
      const newTitle = prompt('Enter new title', b.title);
      if(newTitle && newTitle.trim()){
        b.title = newTitle.trim(); LS.set('books', books); renderAdminBooks();
      }
    }

    function deleteBook(id){
      if(!confirm('Delete this book?')) return;
      let books = LS.get('books') || [];
      books = books.filter(x=>String(x.id)!==String(id));
      LS.set('books', books);
      // remove from user libraries/favorites
      const users = LS.get('users') || [];
      users.forEach(u=>{
        if(u.favorites) u.favorites = u.favorites.filter(x=>String(x)!==String(id));
        if(u.library) u.library = u.library.filter(x=>String(x)!==String(id));
      });
      LS.set('users', users);
      renderAdminBooks();
    }

    /* EDIT modal */
    const modal = document.getElementById('modal');
    const modalBody = document.getElementById('modal-body');
    const modalTitle = document.getElementById('modal-title');
    const modalSave = document.getElementById('modal-save');

    function openEditModal(id){
      const books = LS.get('books') || [];
      const b = books.find(x=>String(x.id)===String(id));
      if(!b) return;
      modal.style.display = 'flex';
      modalTitle.textContent = 'Edit Book';
      modalBody.innerHTML = `
        <label>Title</label><input id="m-title" value="${escapeHtml(b.title)}" />
        <label>Author</label><input id="m-author" value="${escapeHtml(b.author)}" />
        <label>Cover URL</label><input id="m-cover" value="${escapeHtml(b.cover||'')}" />
        <label>Description</label><textarea id="m-desc" rows="4">${escapeHtml(b.desc||'')}</textarea>
      `;
      modalSave.onclick = ()=>{
        const books2 = LS.get('books') || [];
        const book = books2.find(x=>String(x.id)===String(id));
        book.title = document.getElementById('m-title').value.trim();
        book.author = document.getElementById('m-author').value.trim();
        book.cover = document.getElementById('m-cover').value.trim();
        book.desc = document.getElementById('m-desc').value.trim();
        LS.set('books', books2); closeModal(); renderAdminBooks();
      };
    }
    window.closeModal = ()=>{ modal.style.display='none' };

    /* search */
    search.addEventListener('input', (e)=> renderAdminBooks(e.target.value));

  } // end admin.html

  /* ============ User Dashboard ============ */
  if(path === 'user.html'){
    const current = getCurrentUser();
    if(!current || current.role !== 'user'){ location.href='user-login.html'; return; }

    // ensure the user object in LS has favorites and library arrays
    const users = LS.get('users') || [];
    let realUser = users.find(u=>u.id === current.id);
    if(!realUser){ realUser = current; users.push(realUser); LS.set('users', users); }
    if(!realUser.favorites) realUser.favorites = [];
    if(!realUser.library) realUser.library = [];
    LS.set('users', users);
    saveCurrentUser(realUser);

    const logout = document.getElementById('logout-user');
    logout.addEventListener('click', ()=>{ LS.remove('currentUser'); location.href='index.html' });

    const booksContainer = document.getElementById('user-books');
    const search = document.getElementById('user-search');
    const showAll = document.getElementById('show-all');
    const showFavs = document.getElementById('show-favs');
    const showLib = document.getElementById('show-library');

    let mode = 'all'; // or 'favs' or 'library'
    function renderUserBooks(filter=''){
      const books = LS.get('books') || [];
      const users = LS.get('users') || [];
      const me = users.find(u=>u.id === realUser.id);
      const q = filter.toLowerCase();
      let list = books.slice();
      if(mode==='favs') list = books.filter(b=> me.favorites.some(id=>String(id)===String(b.id)));
      if(mode==='library') list = books.filter(b=> me.library.some(id=>String(id)===String(b.id)));
      list = list.filter(b=> !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
      booksContainer.innerHTML = '';
      list.forEach(b=>{
        const div = document.createElement('div');
        div.className = 'book card';
        const isFav = me.favorites.some(id=>String(id)===String(b.id));
        const inLib = me.library.some(id=>String(id)===String(b.id));
        div.innerHTML = `
          <img src="${b.cover || 'https://via.placeholder.com/70x90?text=Book'}" alt="">
          <div class="meta">
            <h3>${escapeHtml(b.title)}</h3>
            <p class="muted">${escapeHtml(b.author)}</p>
            <p style="color:var(--muted);margin-top:6px">${escapeHtml(truncate(b.desc||'',120))}</p>
          </div>
          <div class="actions">
            <button class="btn small" data-read="${b.id}">Read</button>
            <button class="btn ghost small" data-fav="${b.id}">${isFav ? 'Unfav' : 'Fav'}</button>
            <button class="btn ${inLib ? 'ghost' : ''} small" data-lib="${b.id}">${inLib ? 'In Library' : 'Add to Library'}</button>
          </div>
        `;
        booksContainer.appendChild(div);
      });

      if(list.length===0) booksContainer.innerHTML = '<div style="color:var(--muted)">No books found.</div>';
    }

    renderUserBooks();

    // delegated
    booksContainer.addEventListener('click', (e)=>{
      const readId = e.target.getAttribute('data-read');
      const favId = e.target.getAttribute('data-fav');
      const libId = e.target.getAttribute('data-lib');
      if(readId) return openRead(readId);
      if(favId) return toggleFav(favId);
      if(libId) return toggleLibrary(libId);
    });

    function toggleFav(id){
      const users = LS.get('users') || [];
      const me = users.find(u=>u.id === realUser.id);
      if(!me) return;
      const found = me.favorites.find(x=>String(x)===String(id));
      if(found) me.favorites = me.favorites.filter(x=>String(x)!==String(id));
      else me.favorites.push(id);
      LS.set('users', users);
      realUser = me; saveCurrentUser(me);
      renderUserBooks(search.value);
    }

    function toggleLibrary(id){
      const users = LS.get('users') || [];
      const me = users.find(u=>u.id === realUser.id);
      if(!me) return;
      const found = me.library.find(x=>String(x)===String(id));
      if(found) me.library = me.library.filter(x=>String(x)!==String(id));
      else me.library.push(id);
      LS.set('users', users);
      realUser = me; saveCurrentUser(me);
      renderUserBooks(search.value);
    }

    /* READ modal */
    const readModal = document.getElementById('read-modal');
    const readTitle = document.getElementById('read-title');
    const readDesc = document.getElementById('read-desc');
    window.openRead = (id)=>{
      const books = LS.get('books') || [];
      const b = books.find(x=>String(x.id)===String(id));
      if(!b) return;
      readTitle.textContent = b.title + ' — ' + b.author;
      readDesc.textContent = b.desc || 'No description.';
      readModal.style.display = 'flex';
    };
    window.closeRead = ()=> readModal.style.display='none';

    /* search + filters */
    search.addEventListener('input', (e)=> renderUserBooks(e.target.value));
    showAll.addEventListener('click', ()=> { mode='all'; renderUserBooks(search.value) });
    showFavs.addEventListener('click', ()=> { mode='favs'; renderUserBooks(search.value) });
    showLib.addEventListener('click', ()=> { mode='library'; renderUserBooks(search.value) });

  } // end user.html

}); // DOMContentLoaded

/* --- small helpers used by both admin & user --- */
function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }) }
function truncate(s,n){ return s.length>n ? s.slice(0,n-1)+'…' : s }
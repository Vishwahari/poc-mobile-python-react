// ============================================
// TaskFlow — React via CDN (No Node.js needed!)
// ============================================

const { useState, useEffect } = React;

// ── SVG Icons ──────────────────────────────────────────────
const ICONS = {
  edit: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>,
  trash: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  plus: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  logout: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
};

// ── API Helpers ───────────────────────────────────────────
async function apiCall(endpoint, options = {}) {
  const token = localStorage.getItem("app_token");
  const { headers: extraHeaders, ...rest } = options;

  const config = {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...extraHeaders,
    },
  };

  try {
    const res = await fetch(endpoint, config);
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Request failed");
    return data;
  } catch (err) {
    if (err.message === "Failed to fetch") {
      throw new Error("Cannot connect to server. Check your connection.");
    }
    throw err;
  }
}

const apiLogin = (username, password) => apiCall("/api/login", { method: "POST", body: JSON.stringify({ username, password }) });
const apiGetItems = () => apiCall("/api/items");
const apiCreateItem = (item) => apiCall("/api/items", { method: "POST", body: JSON.stringify(item) });
const apiUpdateItem = (id, item) => apiCall(`/api/items/${id}`, { method: "PUT", body: JSON.stringify(item) });
const apiDeleteItem = (id) => apiCall(`/api/items/${id}`, { method: "DELETE" });


// ── Main App Component ─────────────────────────────────────
function App() {
  const [token, setToken] = useState(localStorage.getItem('app_token'));
  const [username, setUsername] = useState(localStorage.getItem('app_user'));

  const handleLoginSuccess = (newToken, newUser) => {
    localStorage.setItem('app_token', newToken);
    localStorage.setItem('app_user', newUser);
    setToken(newToken);
    setUsername(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('app_token');
    localStorage.removeItem('app_user');
    setToken(null);
    setUsername(null);
  };

  return (
    <React.Fragment>
      {!token ? (
        <Login onLogin={handleLoginSuccess} />
      ) : (
        <Dashboard username={username} onLogout={handleLogout} />
      )}
    </React.Fragment>
  );
}

// ── Login Component ────────────────────────────────────────
function Login({ onLogin }) {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await apiLogin(user, pass);
      onLogin(result.token, result.username);
    } catch (err) {
      setError(err.message || 'Invalid credentials. Use admin / password123');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box glass-card">
        <div className="text-center" style={{ marginBottom: '2rem' }}>
          <h1 style={{ color: 'var(--text-primary)' }}>TaskFlow</h1>
          <p>Sign in to manage your tasks (React CDN)</p>
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Username</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. admin" 
              required 
              value={user}
              onChange={e => setUser(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••" 
              required 
              value={pass}
              onChange={e => setPass(e.target.value)}
            />
          </div>
          <button type="submit" className="btn" style={{ width:'100%', justifyContent:'center', marginTop:'1rem', padding:'1rem'}} disabled={loading}>
            {loading ? <div className="spinner"></div> : 'Sign In'}
          </button>
          <p style={{ marginTop:'1.5rem', fontSize:'0.875rem', textAlign:'center', opacity:0.7 }}>
            Demo: admin / password123
          </p>
        </form>
      </div>
    </div>
  );
}

// ── Dashboard Component ────────────────────────────────────
function Dashboard({ username, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await apiGetItems();
      setItems(data);
    } catch (err) {
      console.error('Failed to load items:', err);
      if (err.message.includes('token') || err.message.includes('expired')) {
        onLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const openNewModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await apiDeleteItem(id);
      loadItems();
    } catch (err) {
      alert("Failed to delete: " + err.message);
    }
  };

  const handleSave = async (payload) => {
    try {
      if (editingItem) {
        await apiUpdateItem(editingItem.id, payload);
      } else {
        await apiCreateItem(payload);
      }
      setIsModalOpen(false);
      loadItems();
    } catch (err) {
      alert("Failed to save: " + err.message);
    }
  };

  return (
    <div className="container" style={{ paddingTop: '1.5rem' }}>
      <header className="dashboard-header">
        <div>
          <h2>TaskFlow</h2>
          <p>Manage your tasks and projects</p>
        </div>
        <div className="header-actions flex-center" style={{ gap:'1rem', flexWrap:'wrap' }}>
          <span style={{ fontSize:'0.875rem', color:'var(--text-secondary)' }}>Welcome, {username}</span>
          <button onClick={onLogout} className="btn btn-outline">{ICONS.logout} Logout</button>
          <button onClick={openNewModal} className="btn">{ICONS.plus} New Item</button>
        </div>
      </header>

      <div>
        {loading ? (
          <div className="flex-center" style={{ height:'300px' }}>
            <div className="spinner spinner-lg"></div>
          </div>
        ) : items.length === 0 ? (
          <div className="data-table-container text-center" style={{ padding:'3rem', color:'var(--text-secondary)' }}>
            No items available. Click "New Item" to get started.
          </div>
        ) : (
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th style={{ textAlign:'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    <td style={{ fontWeight:500, color:'var(--text-primary)' }}>{item.name}</td>
                    <td>{item.description}</td>
                    <td><span className={`badge badge-${item.status.toLowerCase()}`}>{item.status}</span></td>
                    <td style={{ textAlign:'right' }}>
                      <div style={{ display:'flex', gap:'0.5rem', justifyContent:'flex-end' }}>
                        <button className="icon-btn icon-btn-edit" onClick={() => openEditModal(item)} title="Edit">{ICONS.edit}</button>
                        <button className="icon-btn icon-btn-delete" onClick={() => handleDelete(item.id)} title="Delete">{ICONS.trash}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <Modal 
          item={editingItem} 
          onClose={() => setIsModalOpen(false)} 
          onSave={handleSave} 
        />
      )}
    </div>
  );
}

// ── Modal Component ────────────────────────────────────────
function Modal({ item, onClose, onSave }) {
  const [name, setName] = useState(item ? item.name : '');
  const [description, setDescription] = useState(item ? item.description : '');
  const [status, setStatus] = useState(item ? item.status : 'Active');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ name, description, status });
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if(e.target.className === 'modal-overlay') onClose(); }}>
      <div className="modal-content glass-card">
        <h3 style={{ marginBottom:'1.5rem', color:'var(--text-primary)' }}>
          {item ? 'Edit Item' : 'Create New Item'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Item Name</label>
            <input 
              className="input-field" 
              required 
              placeholder="Enter item name"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Description</label>
            <input 
              className="input-field" 
              required 
              placeholder="Brief description"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Status</label>
            <select 
              className="input-field" 
              value={status} 
              onChange={e => setStatus(e.target.value)}
            >
              <option value="Active" style={{ background:'var(--bg-primary)' }}>Active</option>
              <option value="Pending" style={{ background:'var(--bg-primary)' }}>Pending</option>
              <option value="Inactive" style={{ background:'var(--bg-primary)' }}>Inactive</option>
            </select>
          </div>
          <div style={{ display:'flex', gap:'1rem', marginTop:'2rem' }}>
            <button type="button" onClick={onClose} className="btn btn-outline" style={{ flex:1 }}>Cancel</button>
            <button type="submit" className="btn" style={{ flex:1, justifyContent:'center' }}>
              {item ? 'Save Changes' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Mount the App
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);

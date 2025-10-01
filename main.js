// main.js  →  Wallet Web3 (MetaMask + Phantom) + Feed
import './style.css';
import { createClient } from 'https://esm.sh/@supabase/supabase-js';
import { ethers } from 'https://esm.sh/ethers';
import { Connection, PublicKey } from 'https://esm.sh/@solana/web3.js';

// Supabase
const supabase = createClient(
  'https://irydjhemllwukfcmwjcf.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlyeWRqaGVtbGx3dWtmY213amNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg5Njc3NzMsImV4cCI6MjA3NDU0Mzc3M30.w3lTKH0EPVEMRcZ2PO_Z9aEWHbrAhX1aB7GY7Jbr358'
);

// Wallet state
let ethBalance = '0';
let solBalance = '0';

// HTML
document.querySelector('#app').innerHTML = `
  <div class="p-4 max-w-2xl mx-auto space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold">ChatW</h1>
      <button id="authBtn" class="px-4 py-2 bg-gray-600 text-white rounded">Connexion</button>
    </div>

    <!-- Wallet -->
    <div class="border rounded p-4">
      <h2 class="text-lg font-semibold mb-2">Wallet Web3</h2>
      <div class="flex gap-2">
        <button id="connectEth" class="px-4 py-2 bg-orange-600 text-white rounded">Connect MetaMask</button>
        <button id="connectSol" class="px-4 py-2 bg-purple-600 text-white rounded">Connect Phantom</button>
      </div>
      <div class="mt-3 space-y-1">
        <p>ETH : <span id="ethBal">--</span></p>
        <p>SOL : <span id="solBal">--</span></p>
      </div>
    </div>

    <!-- Feed -->
    <div class="border rounded p-4">
      <h2 class="text-lg font-semibold mb-2">Feed</h2>
      <div class="flex gap-2 mb-4">
        <textarea id="postContent" class="flex-1 border rounded p-2" rows="2" placeholder="Quoi de neuf ?"></textarea>
        <button id="postBtn" class="px-4 py-2 bg-blue-600 text-white rounded">Publier</button>
      </div>
      <div id="postsList" class="space-y-4"></div>
    </div>
  </div>
`;

// Auth
document.getElementById('authBtn').addEventListener('click', async () => {
  const email = prompt('Email :');
  const pwd   = prompt('Mot de passe :');
  if (!email || !pwd) return;
  const { error } = await supabase.auth.signInWithPassword({ email, password: pwd });
  if (error) alert(error.message); else { alert('✅ Connecté'); loadPosts(); }
});

// MetaMask
document.getElementById('connectEth').addEventListener('click', async () => {
  if (!window.ethereum) { alert('Installe MetaMask'); return; }
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const bal = await provider.getBalance(address);
  ethBalance = ethers.formatEther(bal);
  document.getElementById('ethBal').textContent = ethBalance.slice(0, 6) + ' ETH';
});

// Phantom
document.getElementById('connectSol').addEventListener('click', async () => {
  if (!window.solana) { alert('Installe Phantom'); return; }
  await window.solana.connect();
  const pubKey = window.solana.publicKey.toString();
  const conn = new Connection('https://api.mainnet-beta.solana.com');
  const bal = await conn.getBalance(new PublicKey(pubKey));
  solBalance = (bal / 1e9).toFixed(4);
  document.getElementById('solBal').textContent = solBalance + ' SOL';
});

// Feed
document.getElementById('postBtn').addEventListener('click', async () => {
  const content = document.getElementById('postContent').value;
  if (!content) return;
  const user = await supabase.auth.getUser();
  if (!user.data.user) { alert('Connecte-toi d’abord'); return; }
  await supabase.from('posts').insert({ content, user_id: user.data.user.id });
  document.getElementById('postContent').value = '';
  loadPosts();
});

async function loadPosts() {
  const { data, error } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
  if (error) return;
  const list = document.getElementById('postsList');
  list.innerHTML = data.map(p => `
    <div class="border rounded p-4">
      <p class="text-gray-700">${p.content}</p>
      <p class="text-xs text-gray-500">${new Date(p.created_at).toLocaleString()}</p>
      <button class="like-btn" data-id="${p.id}">❤️ ${p.likes}</button>
    </div>
  `).join('');
}

// Like
document.addEventListener('click', async (e) => {
  if (e.target.classList.contains('like-btn')) {
    const id = e.target.dataset.id;
    await supabase.rpc('increment_likes', { post_id: id });
    loadPosts();
  }
});

// Auto-load
loadPosts();
// Feed mini (20 lignes) → ajoute après le Wallet
document.querySelector('#app').innerHTML += `
  <div class="p-4 max-w-2xl mx-auto">
    <h2 class="text-lg font-semibold mb-2">Feed</h2>
    <div class="flex gap-2 mb-4">
      <textarea id="postContent" class="flex-1 border rounded p-2" rows="2" placeholder="Quoi de neuf ?"></textarea>
      <button id="postBtn" class="px-4 py-2 bg-blue-600 text-white rounded">Publier</button>
    </div>
    <div id="postsList" class="space-y-4"></div>
  </div>
`;

// Publier mini
document.getElementById('postBtn').addEventListener('click', async () => {
  const content = document.getElementById('postContent').value;
  if (!content) return;
  const user = await supabase.auth.getUser();
  if (!user.data.user) { alert('Connecte-toi d’abord'); return; }
  await supabase.from('posts').insert({ content, user_id: user.data.user.id });
  document.getElementById('postContent').value = '';
  loadPosts();
});

// Charger les posts
async function loadPosts() {
  const { data } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
  const list = document.getElementById('postsList');
  list.innerHTML = data.map(p => `
    <div class="border rounded p-4">
      <p class="text-gray-700">${p.content}</p>
      <p class="text-xs text-gray-500">${new Date(p.created_at).toLocaleString()}</p>
      <button class="like-btn" data-id="${p.id}">❤️ ${p.likes}</button>
    </div>
  `).join('');
}

loadPosts();
// Like mini (10 lignes) → ajoute après le Feed
document.addEventListener('click', async (e) => {
  if (e.target.classList.contains('like-btn')) {
    const id = e.target.dataset.id;
    await supabase.rpc('increment_likes', { post_id: id });
    loadPosts(); // recharge les posts → like +1
  }
});

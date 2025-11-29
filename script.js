const API_URL = 'http://localhost:4000';
let map = null;
let userMap = null;
let uploadedFiles = [];
let userLat = null;
let userLng = null;
let complaintMarkers = [];
let selectedMarker = null;
let currentUser = null;
let currentLocationMarker = null;

// Check if user is logged in on page load
window.onload = () => {
  const savedUser = localStorage.getItem('currentUser');
  const savedUserType = localStorage.getItem('userType');
  
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    if (savedUserType === 'admin') {
      showAdminPortal();
    } else {
      showUserPortal();
    }
  }
};

// Navigation Functions
function showAuth() {
  document.getElementById('landingPage').classList.add('hidden');
  document.getElementById('authPortal').classList.add('active');
}

function backToHome() {
  document.getElementById('landingPage').classList.remove('hidden');
  document.getElementById('authPortal').classList.remove('active');
  document.getElementById('adminLogin').classList.remove('active');
}

function showAdminLogin() {
  document.getElementById('landingPage').classList.add('hidden');
  document.getElementById('authPortal').classList.remove('active');
  document.getElementById('adminLogin').classList.add('active');
}

function cancelAdminLogin() {
  document.getElementById('adminLogin').classList.remove('active');
  document.getElementById('landingPage').classList.remove('hidden');
}

function showServices() {
  document.getElementById('services').scrollIntoView({ behavior: 'smooth' });
}

function showData() {
  alert('Live data dashboard coming soon!');
}

// Auth Tab Switching
function switchAuthTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const tabs = document.querySelectorAll('.auth-tab');
  
  tabs.forEach(t => t.classList.remove('active'));
  
  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabs[0].classList.add('active');
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    tabs[1].classList.add('active');
  }
}

function showAlert(elementId, message, type) {
  const alert = document.getElementById(elementId);
  alert.textContent = message;
  alert.className = `alert ${type} show`;
  
  setTimeout(() => {
    alert.classList.remove('show');
  }, 5000);
}

// User Login
document.getElementById('loginForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  const email = document.getElementById('login_email').value;
  const password = document.getElementById('login_password').value;

  try {
    const response = await fetch(`${API_URL}/user/login`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      currentUser = data.user;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      localStorage.setItem('userType', 'user');
      showUserPortal();
      showAlert('loginAlert', 'Login successful!', 'success');
    } else {
      showAlert('loginAlert', data.message || 'Invalid credentials', 'error');
    }
  } catch (error) {
    console.error('Login error:', error);
    showAlert('loginAlert', 'Server connection failed. Please ensure the server is running on port 4000.', 'error');
  }
});

// User Registration
document.getElementById('registerForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  try {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        name: document.getElementById('reg_name').value,
        email: document.getElementById('reg_email').value,
        password: document.getElementById('reg_password').value
      })
    });
    const data = await response.json();
    
    if (data.success) {
      showAlert('loginAlert', 'Registration successful! Please login.', 'success');
      setTimeout(() => {
        switchAuthTab('login');
      }, 2000);
      e.target.reset();
    } else {
      showAlert('loginAlert', data.message || 'Registration failed', 'error');
    }
  } catch (error) {
    console.error('Registration error:', error);
    showAlert('loginAlert', 'Registration failed. Please ensure the server is running.', 'error');
  }
});

// Show User Portal
function showUserPortal() {
  document.getElementById('authPortal').classList.remove('active');
  document.getElementById('landingPage').classList.add('hidden');
  document.getElementById('userPortal').classList.add('active');
  document.getElementById('authButtons').classList.add('hidden');
  document.getElementById('userInfoDisplay').classList.remove('hidden');
  
  document.getElementById('displayUserName').textContent = currentUser.name;
  document.getElementById('displayUserId').textContent = currentUser.id;
  document.getElementById('dashUserName').textContent = currentUser.name;
  
  loadUserComplaints();
}

// Show Admin Portal
function showAdminPortal() {
  document.getElementById('adminLogin').classList.remove('active');
  document.getElementById('landingPage').classList.add('hidden');
  document.getElementById('adminPortal').classList.add('active');
  document.getElementById('userInfoDisplay').classList.remove('hidden');
  document.getElementById('authButtons').classList.add('hidden');
  document.getElementById('displayUserName').textContent = 'Admin';
  document.getElementById('displayUserId').textContent = 'ADMIN';
  
  loadAllComplaints();
}

// User Logout
function logout() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  localStorage.removeItem('userType');
  document.getElementById('userPortal').classList.remove('active');
  document.getElementById('landingPage').classList.remove('hidden');
  document.getElementById('userInfoDisplay').classList.add('hidden');
  document.getElementById('authButtons').classList.remove('hidden');
  
  document.getElementById('loginForm').reset();
}

// Admin Logout
function logoutAdmin() {
  currentUser = null;
  localStorage.removeItem('currentUser');
  localStorage.removeItem('userType');
  document.getElementById('adminPortal').classList.remove('active');
  document.getElementById('landingPage').classList.remove('hidden');
  document.getElementById('userInfoDisplay').classList.add('hidden');
  document.getElementById('authButtons').classList.remove('hidden');
}

// Show Tab (User Portal)
function showTab(event, tabName) {
  event.preventDefault();
  
  const tabs = document.querySelectorAll('#userPortal .content-section');
  const navItems = document.querySelectorAll('#userPortal .nav-item');
  
  tabs.forEach(tab => tab.classList.remove('active'));
  navItems.forEach(item => item.classList.remove('active'));
  
  document.getElementById(tabName).classList.add('active');
  event.currentTarget.classList.add('active');
  
  if (tabName === 'dashboard' || tabName === 'myComplaints') {
    loadUserComplaints();
  }
}

// Show Admin Tab
function showAdminTab(event, tabName) {
  event.preventDefault();
  
  const tabs = document.querySelectorAll('#adminPortal .content-section');
  const navItems = document.querySelectorAll('#adminPortal .nav-item');
  
  tabs.forEach(tab => tab.classList.remove('active'));
  navItems.forEach(item => item.classList.remove('active'));
  
  document.getElementById(tabName).classList.add('active');
  event.currentTarget.classList.add('active');
  
  if (tabName === 'adminMap') {
    setTimeout(() => {
      initMap();
      loadComplaintsMap();
    }, 100);
  }
}

// Load User Complaints
async function loadUserComplaints() {
  if (!currentUser) return;
  
  try {
    const response = await fetch(`${API_URL}/user/${currentUser.id}/complaints`);
    const complaints = await response.json();
    
    // Update stats
    document.getElementById('totalComplaints').textContent = complaints.length;
    
    const pending = complaints.filter(c => !c.status || c.status === 'Pending').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    
    document.getElementById('pendingComplaints').textContent = pending;
    document.getElementById('resolvedComplaints').textContent = resolved;
    
    // Update dashboard recent complaints
    const recentDiv = document.getElementById('recentComplaints');
    const myComplaintsDiv = document.getElementById('userComplaintsList');
    
    if (complaints.length === 0) {
      const noComplaintsMsg = `
        <div style="text-align: center; padding: 40px; color: #64748b;">
          <div style="font-size: 4em; margin-bottom: 20px;">📭</div>
          <p style="font-size: 1.2em; margin-bottom: 10px;">No complaints yet</p>
          <p>Click "Report Issue" to submit your first complaint</p>
        </div>
      `;
      recentDiv.innerHTML = noComplaintsMsg;
      myComplaintsDiv.innerHTML = noComplaintsMsg;
      return;
    }
    
    // Show recent 3 complaints on dashboard
    const recentComplaints = complaints.slice(0, 3);
    recentDiv.innerHTML = recentComplaints.map(c => createComplaintCard(c)).join('');
    
    // Show all complaints in My Complaints tab
    myComplaintsDiv.innerHTML = complaints.map(c => createComplaintCard(c)).join('');
    
  } catch (error) {
    console.error('Failed to load complaints:', error);
  }
}

// Create Complaint Card
function createComplaintCard(complaint) {
  const status = complaint.status || 'Pending';
  const statusClass = status.toLowerCase().replace(' ', '-');
  
  let imagesHtml = '';
  if (complaint.images) {
    const imageNames = complaint.images.split(',');
    imagesHtml = imageNames.slice(0, 3).map(img => 
      `<img src="${API_URL}/uploads/${img.trim()}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 6px; cursor: pointer; margin-right: 5px; border: 2px solid #e2e8f0;" onclick="openImageModal('${API_URL}/uploads/${img.trim()}')" alt="Complaint image">`
    ).join(' ');
    if (imageNames.length > 3) {
      imagesHtml += `<span style="color: #64748b; font-size: 0.9em;"> +${imageNames.length - 3} more</span>`;
    }
  }
  
  let locationHtml = 'No location';
  if (complaint.latitude && complaint.longitude) {
    locationHtml = `<a href="https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}" target="_blank" style="color: #2563eb; text-decoration: none; font-weight: 600;">📍 View on Map</a>`;
  }
  
  const statusColors = {
    'pending': 'background: #fff3cd; color: #856404;',
    'in-progress': 'background: #d1ecf1; color: #0c5460;',
    'resolved': 'background: #d4edda; color: #155724;'
  };
  
  return `
    <div style="background: white; padding: 1.5rem; border-radius: 10px; border-left: 4px solid #2563eb; margin-bottom: 1rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <h4 style="color: #2563eb; margin-bottom: 0.75rem; font-size: 1.2em;">🆔 Complaint #${complaint.id}</h4>
      <p style="margin: 0.5rem 0; color: #2d3748;"><strong>Type:</strong> ${complaint.issue_type}</p>
      <p style="margin: 0.5rem 0; color: #2d3748;"><strong>Description:</strong> ${complaint.description}</p>
      <p style="margin: 0.5rem 0; color: #2d3748;"><strong>Location:</strong> ${locationHtml}</p>
      <p style="margin: 0.5rem 0; color: #2d3748;"><strong>Status:</strong> <span style="padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.85rem; font-weight: 600; ${statusColors[statusClass]}">${status}</span></p>
      <p style="margin: 0.5rem 0; color: #64748b; font-size: 0.9em;"><strong>Submitted:</strong> ${new Date(complaint.created_at).toLocaleString()}</p>
      ${imagesHtml ? `<div style="margin-top: 1rem;"><strong>Images:</strong><br><div style="margin-top: 0.5rem;">${imagesHtml}</div></div>` : ''}
    </div>
  `;
}

// Get User Location
function getUserLocation() {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser');
    return;
  }

  const btn = event.target;
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '⏳ Getting location...';

  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLat = position.coords.latitude;
      userLng = position.coords.longitude;
      
      console.log('✅ Location captured:', { latitude: userLat, longitude: userLng });
      
      document.getElementById('latitude').value = userLat;
      document.getElementById('longitude').value = userLng;
      
      document.getElementById('locationText').innerHTML = 
        `<strong>📍 Coordinates:</strong><br>` +
        `Lat: ${userLat.toFixed(6)}, Lng: ${userLng.toFixed(6)}<br>` +
        `<small style="color: #27ae60;">Accuracy: ±${Math.round(position.coords.accuracy)}m</small>`;
      document.getElementById('locationInfo').classList.add('show');
      
      btn.disabled = false;
      btn.innerHTML = '✅ Location Captured';
      btn.style.background = '#27ae60';
      btn.style.color = 'white';
      
      setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.style.background = '';
        btn.style.color = '';
      }, 3000);
    },
    (error) => {
      console.error('❌ Geolocation error:', error);
      alert('Unable to get your location. Please allow location access in your browser settings or use "Pick on Map" instead.');
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
}

// Open Location Picker
function openLocationPicker() {
  const mapContainer = document.getElementById('userMapContainer');
  if (mapContainer) {
    mapContainer.style.display = 'block';
  }
  
  setTimeout(() => {
    if (!userMap) {
      let defaultLat = 20.2961;
      let defaultLng = 85.8245;
      
      userMap = L.map('userMap').setView([defaultLat, defaultLng], 12);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(userMap);
      
      // Try to get current location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const currentLat = position.coords.latitude;
            const currentLng = position.coords.longitude;
            
            userMap.setView([currentLat, currentLng], 16);
            
            if (currentLocationMarker) {
              userMap.removeLayer(currentLocationMarker);
            }
            
            currentLocationMarker = L.marker([currentLat, currentLng], {
              icon: L.divIcon({
                html: '<div style="font-size: 35px; color: #27ae60;">📍</div>',
                className: 'current-location-marker',
                iconSize: [35, 35],
                iconAnchor: [17, 35]
              })
            }).addTo(userMap);
            
            currentLocationMarker.bindPopup('<strong>Your Current Location</strong><br>Click anywhere to select different location').openPopup();
          },
          () => {},
          { enableHighAccuracy: true, timeout: 5000 }
        );
      }
      
      // Map click handler
      userMap.on('click', function(e) {
        userLat = e.latlng.lat;
        userLng = e.latlng.lng;
        
        if (selectedMarker) {
          userMap.removeLayer(selectedMarker);
        }
        
        selectedMarker = L.marker([userLat, userLng], {
          icon: L.divIcon({
            html: '<div style="font-size: 35px; color: #3498db;">📌</div>',
            className: 'selected-marker',
            iconSize: [35, 35],
            iconAnchor: [17, 35]
          })
        }).addTo(userMap);
        
        selectedMarker.bindPopup(`<strong>Selected Location</strong><br>${userLat.toFixed(6)}, ${userLng.toFixed(6)}`).openPopup();
      });
    } else {
      userMap.invalidateSize();
    }
  }, 100);
}

// Confirm Location Selection
function confirmLocationSelection() {
  if (!userLat || !userLng) {
    alert('Please click on the map to select a location');
    return;
  }
  
  document.getElementById('latitude').value = userLat;
  document.getElementById('longitude').value = userLng;
  document.getElementById('locationText').innerHTML = 
    `<strong>📍 Selected Location:</strong><br>Lat: ${userLat.toFixed(6)}, Lng: ${userLng.toFixed(6)}`;
  document.getElementById('locationInfo').classList.add('show');
  
  const mapContainer = document.getElementById('userMapContainer');
  if (mapContainer) {
    mapContainer.style.display = 'none';
  }
  
  alert('✅ Location confirmed successfully!');
}

// Close Location Picker
function closeLocationPicker() {
  const mapContainer = document.getElementById('userMapContainer');
  if (mapContainer) {
    mapContainer.style.display = 'none';
  }
}

// Handle Photo Upload
function handlePhotoUpload(event) {
  const files = event.target.files;
  const previewContainer = document.getElementById('previewImages');
  
  if (uploadedFiles.length + files.length > 5) {
    alert('Maximum 5 photos allowed');
    event.target.value = '';
    return;
  }

  Array.from(files).forEach((file) => {
    if (file.size > 5 * 1024 * 1024) {
      alert('File too large: ' + file.name + '. Maximum size is 5MB.');
      return;
    }

    uploadedFiles.push(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const div = document.createElement('div');
      div.style.cssText = 'position: relative; width: 100px; height: 100px; display: inline-block; margin: 5px;';
      div.innerHTML = `
        <img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; border: 2px solid #e2e8f0;" alt="Preview">
        <button onclick="removeImage(${uploadedFiles.length - 1})" type="button" style="position: absolute; top: -8px; right: -8px; background: #e74c3c; color: white; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 16px; line-height: 1; font-weight: bold;">×</button>
      `;
      previewContainer.appendChild(div);
    };
    reader.readAsDataURL(file);
  });
}

// Remove Image
function removeImage(index) {
  uploadedFiles.splice(index, 1);
  const previewContainer = document.getElementById('previewImages');
  previewContainer.innerHTML = '';
  
  uploadedFiles.forEach((file, i) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const div = document.createElement('div');
      div.style.cssText = 'position: relative; width: 100px; height: 100px; display: inline-block; margin: 5px;';
      div.innerHTML = `
        <img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; border: 2px solid #e2e8f0;" alt="Preview">
        <button onclick="removeImage(${i})" type="button" style="position: absolute; top: -8px; right: -8px; background: #e74c3c; color: white; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 16px; line-height: 1; font-weight: bold;">×</button>
      `;
      previewContainer.appendChild(div);
    };
    reader.readAsDataURL(file);
  });
  
  // Reset file input
  document.getElementById('photo_upload').value = '';
}

// Submit Complaint Form
document.getElementById('complaintForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  
  if (!currentUser) {
    alert('Please login first');
    return;
  }
  
  const lat = document.getElementById('latitude').value;
  const lng = document.getElementById('longitude').value;
  
  if (!lat || !lng) {
    alert('⚠️ Please capture your location before submitting the complaint!');
    return;
  }
  
  try {
    const formData = new FormData();
    formData.append('user_id', currentUser.id);
    formData.append('issue_type', document.getElementById('issue_type').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('latitude', lat);
    formData.append('longitude', lng);
    
    uploadedFiles.forEach((file) => {
      formData.append('images', file);
    });

    const response = await fetch(`${API_URL}/complaint/enhanced`, {
      method: 'POST',
      body: formData
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert(`✅ Complaint submitted successfully!\n\nYour Complaint ID is: #${data.complaint_id}\n\nYou can track your complaint in the "My Complaints" section.`);
      
      // Reset form
      this.reset();
      uploadedFiles = [];
      document.getElementById('previewImages').innerHTML = '';
      document.getElementById('locationInfo').classList.remove('show');
      userLat = null;
      userLng = null;
      
      // Reload complaints
      loadUserComplaints();
      
      // Switch to My Complaints tab
      setTimeout(() => {
        document.querySelectorAll('#userPortal .content-section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('#userPortal .nav-item').forEach(i => i.classList.remove('active'));
        document.getElementById('myComplaints').classList.add('active');
        document.querySelectorAll('#userPortal .nav-item')[2].classList.add('active');
      }, 1000);
    } else {
      alert('❌ Failed to submit complaint: ' + (data.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Submission error:', error);
    alert('❌ Submission failed. Please ensure the server is running and try again.');
  }
});

// Admin Login
document.getElementById('adminLoginForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  const username = document.getElementById('admin_username').value;
  const password = document.getElementById('admin_password').value;

  try {
    const response = await fetch(`${API_URL}/admin/login`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      currentUser = data.admin;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      localStorage.setItem('userType', 'admin');
      showAdminPortal();
      showAlert('adminLoginAlert', 'Admin login successful!', 'success');
    } else {
      showAlert('adminLoginAlert', 'Invalid admin credentials', 'error');
    }
  } catch (error) {
    console.error('Admin login error:', error);
    showAlert('adminLoginAlert', 'Server connection failed', 'error');
  }
});

// Load All Complaints (Admin)
async function loadAllComplaints() {
  try {
    const response = await fetch(`${API_URL}/admin/complaints`);
    const allComplaints = await response.json();
    
    const listDiv = document.getElementById('adminComplaintsList');
    
    if (allComplaints.length === 0) {
      listDiv.innerHTML = '<p style="text-align: center; color: #64748b; padding: 2rem;">No complaints found</p>';
      return;
    }

    const html = allComplaints.map(c => {
      const status = c.status || 'Pending';
      let imagesHtml = '';
      
      if (c.images) {
        const imageNames = c.images.split(',');
        if (imageNames.length > 0 && imageNames[0]) {
          const firstImg = `${API_URL}/uploads/${imageNames[0].trim()}`;
          imagesHtml = `<img src="${firstImg}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; cursor: pointer; border: 2px solid #e2e8f0;" onclick="openImageModal('${firstImg}')" alt="Image">`;
        }
      }

      let locationHtml = 'No location';
      if (c.latitude && c.longitude) {
        locationHtml = `<a href="https://www.google.com/maps?q=${c.latitude},${c.longitude}" target="_blank" style="color: #2563eb; text-decoration: none; font-weight: 600;">📍 View Map</a>`;
      }
      
      const statusColors = {
        'Pending': 'background: #fff3cd; color: #856404;',
        'In Progress': 'background: #d1ecf1; color: #0c5460;',
        'Resolved': 'background: #d4edda; color: #155724;'
      };
      
      return `
        <div style="background: white; padding: 1.5rem; border-radius: 10px; border-left: 4px solid #2563eb; margin-bottom: 1.5rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <div style="display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 1rem;">
            <div style="flex: 1; min-width: 300px;">
              <h4 style="color: #2563eb; margin-bottom: 0.75rem; font-size: 1.2em;">🆔 Complaint #${c.id}</h4>
              <p style="margin: 0.5rem 0;"><strong>User ID:</strong> ${c.user_id}</p>
              <p style="margin: 0.5rem 0;"><strong>Type:</strong> ${c.issue_type}</p>
              <p style="margin: 0.5rem 0;"><strong>Description:</strong> ${c.description.substring(0, 150)}${c.description.length > 150 ? '...' : ''}</p>
              <p style="margin: 0.5rem 0;"><strong>Location:</strong> ${locationHtml}</p>
              <p style="margin: 0.5rem 0;"><strong>Status:</strong> <span style="padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.85rem; font-weight: 600; ${statusColors[status]}">${status}</span></p>
              <p style="margin: 0.5rem 0; color: #64748b; font-size: 0.9em;"><strong>Date:</strong> ${new Date(c.created_at).toLocaleString()}</p>
              ${imagesHtml ? `<div style="margin-top: 0.75rem;">${imagesHtml}</div>` : ''}
            </div>
            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
              <button onclick="updateStatus(${c.id}, 'In Progress')" style="padding: 0.5rem 1rem; background: #f39c12; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; white-space: nowrap;">In Progress</button>
              <button onclick="updateStatus(${c.id}, 'Resolved')" style="padding: 0.5rem 1rem; background: #27ae60; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; white-space: nowrap;">✓ Resolve</button>
              <button onclick="deleteComplaint(${c.id})" style="padding: 0.5rem 1rem; background: #e74c3c; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; white-space: nowrap;">✕ Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
    
    listDiv.innerHTML = html;
  } catch (error) {
    console.error('Failed to load complaints:', error);
    const listDiv = document.getElementById('adminComplaintsList');
    listDiv.innerHTML = '<p style="color: #e74c3c; text-align: center; padding: 2rem;">Failed to load complaints. Please check server connection.</p>';
  }
}

// Initialize Map (Admin)
function initMap() {
  if (map) return;
  
  map = L.map('map').setView([20.2961, 85.8245], 12);
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);
}

// Load Complaints Map (Admin)
async function loadComplaintsMap() {
  if (!map) initMap();

  try {
    const response = await fetch(`${API_URL}/admin/complaints/with-location`);
    const complaints = await response.json();
    
    // Clear existing markers
    complaintMarkers.forEach(marker => map.removeLayer(marker));
    complaintMarkers = [];
    
    if (complaints.length === 0) {
      alert('No complaints with location data found');
      return;
    }

    complaints.forEach(complaint => {
      const status = complaint.status || 'Pending';
      const lat = parseFloat(complaint.latitude);
      const lng = parseFloat(complaint.longitude);
      
      if (isNaN(lat) || isNaN(lng)) return;
      
      // Color based on status
      let iconColor = '#e74c3c'; // Red for Pending
      if (status === 'In Progress') iconColor = '#3498db'; // Blue
      if (status === 'Resolved') iconColor = '#27ae60'; // Green
      
      const icon = L.divIcon({
        html: `<div style="font-size: 35px; color: ${iconColor}; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.4));">📍</div>`,
        className: 'custom-marker',
        iconSize: [35, 35],
        iconAnchor: [17, 35]
      });
      
      const popup = `
        <div style="min-width: 280px; font-family: 'Segoe UI', sans-serif;">
          <h3 style="color: ${iconColor}; margin: 0 0 12px 0; font-size: 1.2em; border-bottom: 2px solid ${iconColor}; padding-bottom: 8px;">
            🆔 Complaint #${complaint.id}
          </h3>
          <table style="width: 100%; font-size: 0.95em;">
            <tr>
              <td style="padding: 4px 0; color: #555;"><strong>User ID:</strong></td>
              <td style="padding: 4px 0;">${complaint.user_id}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #555;"><strong>Type:</strong></td>
              <td style="padding: 4px 0;">${complaint.issue_type}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #555;"><strong>Status:</strong></td>
              <td style="padding: 4px 0;">
                <span style="background: ${iconColor}; color: white; padding: 4px 10px; border-radius: 12px; font-size: 0.85em; font-weight: 600;">
                  ${status}
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #555;"><strong>Date:</strong></td>
              <td style="padding: 4px 0;">${new Date(complaint.created_at).toLocaleDateString()}</td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 8px 0 4px 0; color: #555;"><strong>Description:</strong></td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 0 0 8px 0;">${complaint.description.substring(0, 150)}${complaint.description.length > 150 ? '...' : ''}</td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 4px 0; color: #555;"><strong>Coordinates:</strong></td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 0 0 8px 0; font-family: monospace; font-size: 0.9em;">
                ${lat.toFixed(6)}, ${lng.toFixed(6)}
              </td>
            </tr>
          </table>
          <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #ddd;">
            <a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" 
               style="color: #3498db; text-decoration: none; font-weight: 600; display: inline-flex; align-items: center; gap: 6px;">
              🗺️ Open in Google Maps
            </a>
          </div>
        </div>
      `;
      
      const marker = L.marker([lat, lng], { icon }).addTo(map).bindPopup(popup, { maxWidth: 320 });
      complaintMarkers.push(marker);
    });

    // Fit map to show all markers
    if (complaintMarkers.length > 0) {
      const group = L.featureGroup(complaintMarkers);
      map.fitBounds(group.getBounds().pad(0.15));
    }

    alert(`✅ Loaded ${complaints.length} complaints on map`);
    
  } catch (error) {
    console.error('Failed to load map:', error);
    alert('Failed to load complaints on map. Please check server connection.');
  }
}

// Image Modal Functions
function openImageModal(imageSrc) {
  const modal = document.getElementById('imageModal');
  const modalImage = document.getElementById('modalImage');
  
  if (modal && modalImage) {
    modalImage.src = imageSrc;
    modal.classList.add('show');
  } else {
    window.open(imageSrc, '_blank');
  }
}

function closeImageModal() {
  const modal = document.getElementById('imageModal');
  if (modal) {
    modal.classList.remove('show');
  }
}

// Close modal when clicking outside the image
window.onclick = function(event) {
  const modal = document.getElementById('imageModal');
  if (event.target === modal) {
    closeImageModal();
  }
}

// Update Complaint Status (Admin)
async function updateStatus(id, status) {
  if (!confirm(`Are you sure you want to mark Complaint #${id} as "${status}"?`)) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/admin/complaint/${id}/status`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ status })
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      alert(`✅ Complaint #${id} updated to: ${status}`);
      loadAllComplaints();
      if (map) loadComplaintsMap();
    } else {
      alert('❌ Failed to update status: ' + (data.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Update status error:', error);
    alert('❌ Failed to update status. Please check server connection.');
  }
}

// Delete Complaint (Admin)
async function deleteComplaint(id) {
  if (!confirm(`⚠️ Delete complaint #${id}?\n\nThis action cannot be undone!`)) {
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/admin/complaint/${id}`, {
      method: 'DELETE'
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      alert(`✅ Complaint #${id} deleted successfully`);
      loadAllComplaints();
      if (map) loadComplaintsMap();
    } else {
      alert('❌ Failed to delete complaint: ' + (data.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Delete complaint error:', error);
    alert('❌ Failed to delete complaint. Please check server connection.');
  }
}
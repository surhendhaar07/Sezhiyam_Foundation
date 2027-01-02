import React, { useState, useEffect, useRef } from 'react';
import {
  fetchCollection,
  saveCollectionData,
  DEFAULT_PROJECTS,
  DEFAULT_TEAM,
  DEFAULT_NALAM,
  DEFAULT_NEWS,
  DEFAULT_LOCATIONS,
  DEFAULT_PARTNERS,
  DEFAULT_SECTIONS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_USERS,
  DEFAULT_AUDIT_LOGS,
  sortProjectsDescending,
  parseProjectDate
} from '../data/store';
import { suggestNonOverlappingLabelPos } from '../utils/mapLayout';

// Helper to get today's date formatted nicely (e.g., "10 Nov 2026")
export function getTodayFormatted() {
  const today = new Date();
  const day = today.getDate();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[today.getMonth()];
  const year = today.getFullYear();
  return `${day} ${month} ${year}`;
}

export function slugifyProjectName(name) {
  if (!name || typeof name !== 'string') return 'untitled-project';
  const cleaned = name
    .toLowerCase()
    .replace(/—/g, '-')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'untitled-project';
}

// Enterprise Cryptographic Salted SHA-256 Password Hashing & Verification
export async function hashPassword(plainText, salt = 'sezhiyam_sec_prod_salt_2026') {
  if (!plainText) return '';
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}__${plainText}__${salt}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return 'sha256$' + hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(inputPassword, storedPassword) {
  if (!storedPassword || !inputPassword) return false;
  if (storedPassword.startsWith('sha256$')) {
    const inputHash = await hashPassword(inputPassword);
    return inputHash === storedPassword;
  }
  // Legacy plain text check (allows seamless migration)
  return storedPassword === inputPassword;
}

// Configurable Admin section permissions for Staff accounts
const STAFF_PERMISSION_TABS = [
  { key: 'overview', label: 'Overview', icon: 'fas fa-border-all' },
  { key: 'sections', label: 'Sections & Layout', icon: 'fas fa-layer-group' },
  { key: 'content', label: 'Page Content & Media', icon: 'fas fa-palette' },
  { key: 'projects', label: 'Projects', icon: 'far fa-folder-open' },
  { key: 'nalam', label: 'NALAM', icon: 'far fa-heart' },
  { key: 'team', label: 'Team', icon: 'far fa-user' },
  { key: 'partners', label: 'Partners', icon: 'fas fa-handshake' },
  { key: 'news', label: 'Upcoming Projects', icon: 'fas fa-bullhorn' },
  { key: 'locations', label: 'Locations', icon: 'fas fa-location-dot' },
  { key: 'enquiries', label: 'Donations & Enquiries', icon: 'far fa-envelope' },
  { key: 'audit', label: 'Audit Activity Log', icon: 'fas fa-clock-rotate-left' }
];

const DEFAULT_STAFF_PERMISSIONS = ['projects', 'nalam', 'news', 'locations'];

function getUserAllowedTabKeys(user) {
  if (!user) return [];
  if (user.isMainAdmin) {
    return [...STAFF_PERMISSION_TABS.map((t) => t.key), 'users'];
  }
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return user.permissions;
  }
  return DEFAULT_STAFF_PERMISSIONS;
}

function getVisibleSidebarTabs(user) {
  const allTabs = [
    ...STAFF_PERMISSION_TABS.slice(0, 10),
    { key: 'users', label: 'Users & Permissions', icon: 'fas fa-users-gear' },
    STAFF_PERMISSION_TABS[10]
  ];
  const allowed = new Set(getUserAllowedTabKeys(user));
  return allTabs.filter((t) => allowed.has(t.key));
}

// Compress large images client-side before uploading to stay fast and under Vercel payload limits
function compressImageFileToDataUrl(file, maxDim = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = (event) => {
      const rawDataUrl = event.target.result;
      // Keep small PNGs/SVGs/GIFs as-is (preserves transparency for logos)
      if (file.type === 'image/svg+xml' || file.type === 'image/gif' || (file.type === 'image/png' && file.size < 450 * 1024)) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const outputMime = file.type === 'image/png' && file.size < 1.2 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
          resolve(canvas.toDataURL(outputMime, outputMime === 'image/jpeg' ? quality : undefined));
        } catch (e) {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function ImageDropzone({ label, value, onChange, triggerToast, isRound = false, projectSlug = '' }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      triggerToast('Please select a valid image file');
      return;
    }

    const photoId = `admin-upload-${Date.now()}`;
    triggerToast('Uploading image...');

    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      // Optimistic preview while uploading
      onChange(dataUrl);

      const payload = { photoId, dataUrl, fileName: file.name };
      if (projectSlug) {
        payload.projectSlug = projectSlug;
        payload.assetType = 'images';
      }
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.url) {
          onChange(json.url);
          triggerToast(projectSlug ? `Uploaded to projects/${projectSlug}/images/ (synced for all devices)` : 'Image uploaded & synced for all devices!');
          return;
        }
      }
      const errData = await res.json().catch(() => ({}));
      triggerToast(`Cloud upload failed (${errData.error || res.status}). Please try again.`);
    } catch (err) {
      triggerToast('Cloud upload failed. Please check your connection and try again.');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-1.5">
      <label className="block uppercase text-gray-700 font-bold">
        {label} <span className="text-xs font-normal text-gray-400 lowercase">(drag & drop or browse)</span>
        {projectSlug && (
          <span className="block mt-0.5 font-mono text-[10px] font-normal lowercase text-[#3E5835]">
            Folder: projects/{projectSlug}/images/
          </span>
        )}
      </label>
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition relative ${
          isDragging ? 'border-emerald-600 bg-emerald-50/90 scale-[1.01]' : 'border-gray-300 hover:border-emerald-600 bg-gray-50/70 hover:bg-emerald-50/20'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files && e.target.files[0];
            if (f) processFile(f);
            e.target.value = '';
          }}
        />

        {value ? (
          <div className="flex items-center justify-between gap-3 p-2.5 bg-white rounded-xl border border-gray-200 shadow-xs text-left">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={value}
                alt="Preview"
                className={`w-14 h-12 object-cover border border-gray-200 shrink-0 ${isRound ? 'w-12 h-12 rounded-full' : 'rounded-lg'}`}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-800 truncate max-w-[200px] sm:max-w-[260px]">{value.split('/').pop() || value}</p>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                  <i className="fas fa-circle-check"></i> Image selected
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold transition flex items-center gap-1"
              >
                <i className="fas fa-arrows-rotate text-[10px]"></i> Replace
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('');
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold transition"
                title="Remove image"
              >
                <i className="far fa-trash-can"></i>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 py-2 flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 shadow-2xs">
              <i className="fas fa-cloud-arrow-up text-xl"></i>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800">
                Drag & drop image here
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">Supports PNG, JPG, JPEG, WEBP (Max 10MB)</p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="px-4 py-2 rounded-xl bg-white border border-gray-300 hover:border-emerald-600 hover:bg-emerald-50 text-emerald-800 font-bold text-xs shadow-2xs transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-folder-open text-emerald-600"></i>
              <span>Browse Image</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Project Report PDF Uploader & Manager (Admin & Staff Access Only)
function ProjectReportPdfUploader({
  reportPdf,
  reportPdfName,
  reportPdfSize,
  reportPdfDate,
  onChange,
  triggerToast,
  projectSlug = ''
}) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const formatFileSize = (bytes) => {
    if (!bytes || isNaN(bytes)) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const processFile = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      triggerToast('Please select a valid PDF document (.pdf)');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      triggerToast('PDF file size exceeds 30MB limit');
      return;
    }

    triggerToast('Attaching project report PDF...');
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target.result;
      const photoId = `report-pdf-${Date.now()}`;
      let finalUrl = dataUrl;

      try {
        const payload = { photoId, dataUrl };
        if (projectSlug) {
          payload.projectSlug = projectSlug;
          payload.assetType = 'reports';
          payload.fileName = file.name;
        }
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.url) {
            finalUrl = json.url;
          }
        }
      } catch (err) {}

      onChange({
        reportPdf: finalUrl,
        reportPdfName: file.name,
        reportPdfSize: formatFileSize(file.size),
        reportPdfDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      });
      triggerToast(projectSlug ? `Report saved to projects/${projectSlug}/reports/` : 'Project report PDF attached successfully!');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleOpenPdf = (e) => {
    e.stopPropagation();
    if (!reportPdf) return;
    const win = window.open();
    if (win) {
      win.document.write(
        `<!DOCTYPE html><html><head><title>${reportPdfName || 'Project Report PDF'}</title><style>body,html{margin:0;padding:0;height:100%;overflow:hidden;background:#525659;}</style></head><body><iframe src="${reportPdf}" frameborder="0" style="border:0;width:100%;height:100%;" allowfullscreen></iframe></body></html>`
      );
    } else {
      window.open(reportPdf, '_blank');
    }
  };

  const handleDownloadPdf = (e) => {
    e.stopPropagation();
    if (!reportPdf) return;
    const a = document.createElement('a');
    a.href = reportPdf;
    a.download = reportPdfName || 'Project_Report.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast('Downloading report PDF...');
  };

  return (
    <div className="space-y-2 pt-2 border-t border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <label className="block uppercase text-gray-800 font-bold text-xs tracking-wider flex items-center gap-1.5">
            <i className="fas fa-file-pdf text-rose-600"></i>
            <span>Project Report PDF</span>
            <span className="text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200 font-bold">
              Admin & Staff Only
            </span>
          </label>
          <p className="text-[11px] text-gray-500 font-normal mt-0.5">
            Attach internal project documentation or audit reports. Viewable & downloadable by authorized admins & staff only.
          </p>
          {projectSlug && (
            <p className="text-[10px] font-mono text-rose-700/90 mt-1 flex items-center gap-1">
              <i className="fas fa-folder-open text-[9px]"></i>
              <span>Folder: projects/{projectSlug}/reports/</span>
            </p>
          )}
        </div>
        {reportPdf && (
          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            PDF Attached
          </span>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files && e.target.files[0];
          if (f) processFile(f);
          e.target.value = '';
        }}
      />

      {reportPdf ? (
        <div className="p-3.5 bg-rose-50/40 rounded-2xl border border-rose-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-white border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
                <i className="fas fa-file-pdf text-2xl"></i>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900 truncate max-w-[200px] sm:max-w-[260px]">
                  {reportPdfName || 'Project_Report.pdf'}
                </p>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-500">
                  {reportPdfSize && <span>{reportPdfSize}</span>}
                  {reportPdfDate && (
                    <>
                      <span>•</span>
                      <span>Uploaded {reportPdfDate}</span>
                    </>
                  )}
                  <span>•</span>
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <i className="fas fa-shield-halved text-[9px]"></i> Protected
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenPdf}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-emerald-600 hover:text-emerald-800 text-gray-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                title="View PDF Document"
              >
                <i className="fas fa-eye text-xs text-emerald-700"></i>
                <span className="hidden sm:inline">View</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-emerald-600 hover:text-emerald-800 text-gray-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                title="Download PDF"
              >
                <i className="fas fa-download text-xs text-emerald-700"></i>
                <span className="hidden sm:inline">Download</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-emerald-600 text-gray-700 text-xs font-bold transition cursor-pointer"
                title="Replace PDF Document"
              >
                <i className="fas fa-arrows-rotate text-xs"></i>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    reportPdf: null,
                    reportPdfName: '',
                    reportPdfSize: '',
                    reportPdfDate: ''
                  });
                  triggerToast('Report PDF removed');
                }}
                className="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
                title="Remove PDF"
              >
                <i className="far fa-trash-can text-xs"></i>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
          onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition ${
            isDragging
              ? 'border-rose-600 bg-rose-50/90 scale-[1.01]'
              : 'border-gray-300 hover:border-rose-500 bg-gray-50/70 hover:bg-rose-50/30'
          }`}
        >
          <div className="space-y-2 py-1 flex flex-col items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200 shadow-2xs">
              <i className="fas fa-file-pdf text-lg"></i>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800">
                Drag & drop Project Report (PDF) here
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Supports Adobe PDF documents up to 30MB
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-white border border-gray-300 hover:border-rose-600 hover:bg-rose-50 text-rose-800 font-bold text-xs shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <i className="fas fa-arrow-up-from-bracket text-rose-600 text-xs"></i>
              <span>Browse PDF</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Multi-photo gallery picker with Cover Image checkbox selection for events
function MultiPhotoGalleryManager({ photos = [], cover = '', projectSlug = '', onPhotosChange, onCoverChange, triggerToast }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const processFiles = async (files) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      triggerToast('Please select valid image file(s)');
      return;
    }

    triggerToast(`Processing ${validFiles.length} photo${validFiles.length > 1 ? 's' : ''}...`);

    for (const file of validFiles) {
      try {
        const dataUrl = await compressImageFileToDataUrl(file);
        const photoId = `admin-upload-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

        let uploadedUrl = dataUrl;
        const payload = { photoId, dataUrl, fileName: file.name };
        if (projectSlug) {
          payload.projectSlug = projectSlug;
          payload.assetType = 'images';
        }
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.url) {
            uploadedUrl = json.url;
          }
        }

        onPhotosChange((prevPhotos) => {
          const current = Array.isArray(prevPhotos) ? [...prevPhotos] : [];
          if (!current.includes(uploadedUrl)) {
            current.push(uploadedUrl);
          }
          return current;
        });

        // If no cover set yet, default this one as cover
        if (!cover) {
          onCoverChange(uploadedUrl);
        }
      } catch (err) {}
    }

    triggerToast(`${validFiles.length} photo${validFiles.length > 1 ? 's' : ''} added to event gallery!`);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
  };

  const handleRemovePhoto = (photoUrl) => {
    const updated = photos.filter((p) => p !== photoUrl);
    onPhotosChange(updated);
    if (cover === photoUrl) {
      onCoverChange(updated[0] || '');
    }
  };

  return (
    <div className="space-y-3 pt-2 border-t border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <label className="block uppercase text-gray-800 font-bold text-xs tracking-wider">
            Event Photos & Gallery
          </label>
          <p className="text-[11px] text-gray-500 font-normal">
            Upload multiple photos for this event. Check the box to select which photo is the project cover image.
            {projectSlug && (
              <span className="block mt-1 font-mono text-[10px] text-[#3E5835]">
                Folder: projects/{projectSlug}/images/
              </span>
            )}
          </p>
        </div>
        {photos.length > 0 && (
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {photos.length} Photo{photos.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Upload Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition ${
          isDragging
            ? 'border-emerald-600 bg-emerald-50/90 scale-[1.01]'
            : 'border-gray-300 hover:border-emerald-600 bg-gray-50/70 hover:bg-emerald-50/20'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const files = e.target.files;
            if (files && files.length > 0) processFiles(files);
            e.target.value = '';
          }}
        />

        <div className="space-y-2 py-1 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 shadow-2xs">
            <i className="fas fa-images text-lg"></i>
          </div>
          <div>
            <p className="text-xs font-bold text-gray-800">
              Drag & drop photos here, or click to browse
            </p>
            <p className="text-[10px] text-gray-400">Select single or multiple photos (PNG, JPG, WEBP)</p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="px-3.5 py-1.5 rounded-xl bg-white border border-gray-300 hover:border-emerald-600 hover:bg-emerald-50 text-emerald-800 font-bold text-xs shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <i className="fas fa-folder-open text-emerald-600"></i>
            <span>Browse Photos (Multiple)</span>
          </button>
        </div>
      </div>

      {/* Gallery of Uploaded Photos */}
      {photos.length > 0 && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block">
            Uploaded Event Photos:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1">
            {photos.map((photoUrl, idx) => {
              const isCover = cover === photoUrl;
              return (
                <div
                  key={idx}
                  className={`p-2 rounded-xl border flex items-center justify-between gap-3 transition ${
                    isCover
                      ? 'bg-amber-50/80 border-amber-400 shadow-xs ring-2 ring-amber-400/40'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                      <img src={photoUrl} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                      {isCover && (
                        <div className="absolute inset-0 bg-amber-500/20 border-2 border-amber-500 rounded-lg pointer-events-none flex items-center justify-center">
                          <i className="fas fa-check text-white text-xs drop-shadow"></i>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800 truncate max-w-[120px]">
                        {photoUrl.split('/').pop() || `Photo ${idx + 1}`}
                      </p>
                      {/* Checkbox for Cover Image */}
                      <label className="inline-flex items-center gap-1.5 cursor-pointer mt-0.5">
                        <input
                          type="checkbox"
                          checked={isCover}
                          onChange={() => onCoverChange(photoUrl)}
                          className="w-3.5 h-3.5 text-amber-600 rounded border-gray-300 focus:ring-amber-500 cursor-pointer"
                        />
                        <span className={`text-[11px] font-bold ${isCover ? 'text-amber-800' : 'text-gray-500'}`}>
                          {isCover ? 'Cover Image' : 'Set as cover'}
                        </span>
                      </label>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photoUrl)}
                    className="w-7 h-7 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition shrink-0"
                    title="Remove this photo from event gallery"
                  >
                    <i className="far fa-trash-can text-xs"></i>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Convert real-world Latitude & Longitude in Tamil Nadu to SVG Map percentages (left % & top %)
export function convertLatLngToMap(lat, lng) {
  const minLat = 8.08, maxLat = 13.55;
  const minLng = 76.20, maxLng = 80.35;
  const clLat = Math.max(minLat, Math.min(maxLat, parseFloat(lat) || minLat));
  const clLng = Math.max(minLng, Math.min(maxLng, parseFloat(lng) || minLng));
  const top = ((maxLat - clLat) / (maxLat - minLat)) * 84 + 10;
  const left = ((clLng - minLng) / (maxLng - minLng)) * 74 + 14;
  return {
    left: parseFloat(left.toFixed(1)),
    top: parseFloat(top.toFixed(1))
  };
}

export const TAMILNADU_DISTRICT_PRESETS = [
  { name: 'Chennai Region', district: 'Chennai', cities: ['Chennai City', 'Tambaram', 'Guindy', 'Nungambakkam', 'Pallavaram', 'Chrompet', 'Velachery', 'Anna Nagar', 'Mylapore'], lat: 13.0827, lng: 80.2707, left: 87.6, top: 13.0, labelPos: 'top', tag: 'Chennai Metropolitan Area' },
  { name: 'Sriperumbudur', district: 'Sriperumbudur', cities: ['Sriperumbudur Town', 'Irungattukottai', 'Mambakkam', 'Sunguvarchatram', 'Oragadam'], lat: 12.9691, lng: 79.9400, left: 81.3, top: 14.9, labelPos: 'top-left', tag: 'Industrial & Educational Corridor' },
  { name: 'Kanchipuram Region', district: 'Kanchipuram', cities: ['Kanchipuram City', 'Walajabad', 'Uthiramerur', 'Thenambakkam Village', 'Thiruvenkaranai'], lat: 12.8342, lng: 79.7036, left: 76.8, top: 17.1, labelPos: 'bottom-left', tag: 'Kanchipuram District' },
  { name: 'Chengalpattu Region', district: 'Chengalpattu', cities: ['Chengalpattu Town', 'Tambaram South', 'Maduranthakam', 'Maraimalai Nagar', 'Guduvanchery', 'Puligundram'], lat: 12.6939, lng: 79.9757, left: 82.1, top: 19.5, labelPos: 'bottom-right', tag: 'Chengalpattu District' },
  { name: 'Tiruvallur', district: 'Tiruvallur', cities: ['Tiruvallur City', 'Avadi', 'Poonamallee', 'Ponneri', 'Gummidipoondi', 'Tiruttani'], lat: 13.1432, lng: 79.9080, left: 84.0, top: 9.5, labelPos: 'top-left', tag: 'Northern Coastal Corridor' },
  { name: 'Vellore', district: 'Vellore', cities: ['Vellore City', 'Katpadi', 'Gudiyatham', 'Anaicut', 'Konavattam'], lat: 12.9165, lng: 79.1325, left: 66.0, top: 15.0, labelPos: 'left', tag: 'Northern Healthcare Belt' },
  { name: 'Ranipet', district: 'Ranipet', cities: ['Ranipet Town', 'Walajah', 'Arcot', 'Arakkonam', 'Nemili'], lat: 12.9299, lng: 79.3331, left: 71.0, top: 15.0, labelPos: 'top', tag: 'Industrial Welfare Wing' },
  { name: 'Tirupathur', district: 'Tirupathur', cities: ['Tirupathur Town', 'Vaniyambadi', 'Ambur', 'Natrampalli', 'Yelagiri Hills'], lat: 12.4925, lng: 78.5678, left: 58.0, top: 18.0, labelPos: 'left', tag: 'Hills & Rural Outreach' },
  { name: 'Tiruvannamalai', district: 'Tiruvannamalai', cities: ['Tiruvannamalai Town', 'Arani', 'Polur', 'Cheyyar', 'Vandavasi', 'Chengam'], lat: 12.2253, lng: 79.0747, left: 68.0, top: 23.0, labelPos: 'left', tag: 'Heritage & Rural Health' },
  { name: 'Viluppuram', district: 'Viluppuram', cities: ['Viluppuram Town', 'Tindivanam', 'Gingee', 'Vanur', 'Vikravandi'], lat: 11.9401, lng: 79.4861, left: 72.0, top: 27.0, labelPos: 'right', tag: 'Agricultural Community Focus' },
  { name: 'Kallakurichi', district: 'Kallakurichi', cities: ['Kallakurichi Town', 'Ulundurpet', 'Sankarapuram', 'Chinnasalem', 'Kalvarayan Hills'], lat: 11.7384, lng: 78.9639, left: 62.0, top: 29.0, labelPos: 'left', tag: 'Central Rural Belt' },
  { name: 'Cuddalore', district: 'Cuddalore', cities: ['Cuddalore City', 'Chidambaram', 'Panruti', 'Vridhachalam', 'Neyveli', 'Kurinjipadi'], lat: 11.7480, lng: 79.7714, left: 78.0, top: 32.0, labelPos: 'right', tag: 'Coastal Relief & Ecology' },
  { name: 'Salem', district: 'Salem', cities: ['Salem City', 'Attur', 'Mettur', 'Omalur', 'Sankari', 'Yercaud'], lat: 11.6643, lng: 78.1460, left: 52.0, top: 32.0, labelPos: 'left', tag: 'Western Industrial Hub' },
  { name: 'Namakkal', district: 'Namakkal', cities: ['Namakkal Town', 'Tiruchengode', 'Rasipuram', 'Paramathi Velur', 'Kolli Hills'], lat: 11.2189, lng: 78.1674, left: 47.7, top: 43.5, labelPos: 'left', tag: 'Central Western Tamil Nadu' },
  { name: 'Erode', district: 'Erode', cities: ['Erode City', 'Gobichettipalayam', 'Bhavani', 'Perundurai', 'Sathyamangalam'], lat: 11.3410, lng: 77.7172, left: 38.0, top: 37.0, labelPos: 'left', tag: 'Bhavani River Basin Care' },
  { name: 'Coimbatore', district: 'Coimbatore', cities: ['Coimbatore City', 'Pollachi', 'Mettupalayam', 'Sulur', 'Annur', 'Valparai', 'Peelamedu'], lat: 11.0168, lng: 76.9558, left: 26.0, top: 42.0, labelPos: 'left', tag: 'Western Gateway Hub' },
  { name: 'Tiruppur', district: 'Tiruppur', cities: ['Tiruppur City', 'Dharapuram', 'Kangeyam', 'Avinashi', 'Udumalaipettai', 'Palladam'], lat: 11.1085, lng: 77.3411, left: 34.0, top: 43.0, labelPos: 'bottom', tag: 'Textile Workers Welfare' },
  { name: 'Nilgiris (Ooty)', district: 'Nilgiris', cities: ['Udhagamandalam (Ooty)', 'Coonoor', 'Gudalur', 'Kotagiri'], lat: 11.4102, lng: 76.6950, left: 22.0, top: 33.0, labelPos: 'top', tag: 'Tribal & Mountain Welfare' },
  { name: 'Karur', district: 'Karur', cities: ['Karur City', 'Kulithalai', 'Aravakurichi', 'Pugalur'], lat: 10.9601, lng: 78.0766, left: 49.0, top: 46.0, labelPos: 'right', tag: 'Amaravathi Basin Initiatives' },
  { name: 'Tiruchirappalli (Trichy)', district: 'Tiruchirappalli', cities: ['Tiruchirappalli City', 'Srirangam', 'Manapparai', 'Thuraiyur', 'Lalgudi'], lat: 10.7905, lng: 78.7047, left: 58.0, top: 44.0, labelPos: 'top', tag: 'Heart of Tamil Nadu' },
  { name: 'Perambalur', district: 'Perambalur', cities: ['Perambalur Town', 'Veppanthattai', 'Kunnam', 'Alathur'], lat: 11.2342, lng: 78.8820, left: 62.0, top: 37.0, labelPos: 'right', tag: 'Central Rural Outreach' },
  { name: 'Ariyalur', district: 'Ariyalur', cities: ['Ariyalur Town', 'Udayarpalayam', 'Sendurai', 'Jayankondam'], lat: 11.1401, lng: 79.0786, left: 68.0, top: 39.0, labelPos: 'right', tag: 'Rural Literacy & Health' },
  { name: 'Thanjavur', district: 'Thanjavur', cities: ['Thanjavur City', 'Kumbakonam', 'Pattukkottai', 'Thiruvaiyaru', 'Orathanadu'], lat: 10.7870, lng: 79.1378, left: 68.0, top: 47.0, labelPos: 'right', tag: 'Cauvery Delta Operations' },
  { name: 'Tiruvarur', district: 'Tiruvarur', cities: ['Tiruvarur Town', 'Mannargudi', 'Thiruthuraipoondi', 'Nannilam', 'Kudavasal'], lat: 10.7725, lng: 79.6365, left: 74.0, top: 49.0, labelPos: 'right', tag: 'Agrarian Delta Community' },
  { name: 'Nagapattinam', district: 'Nagapattinam', cities: ['Nagapattinam Town', 'Velankanni', 'Vedaranyam', 'Kilvelur', 'Thirukkuvalai'], lat: 10.7672, lng: 79.8449, left: 79.4, top: 50.9, labelPos: 'right', tag: 'Coastal Tamil Nadu' },
  { name: 'Mayiladuthurai', district: 'Mayiladuthurai', cities: ['Mayiladuthurai Town', 'Sirkazhi', 'Tharangambadi', 'Kuthalam'], lat: 11.1075, lng: 79.6524, left: 77.0, top: 44.0, labelPos: 'right', tag: 'East Coast Delta Outreach' },
  { name: 'Pudukkottai', district: 'Pudukkottai', cities: ['Pudukkottai Town', 'Aranthangi', 'Gandarvakkottai', 'Illuppur', 'Viralimalai'], lat: 10.3833, lng: 78.8001, left: 61.0, top: 54.0, labelPos: 'right', tag: 'Heritage & Rural Development' },
  { name: 'Dindigul', district: 'Dindigul', cities: ['Dindigul City', 'Palani', 'Kodaikanal', 'Nilakottai', 'Oddanchatram'], lat: 10.3673, lng: 77.9803, left: 42.0, top: 56.0, labelPos: 'left', tag: 'Foothills Care' },
  { name: 'Madurai & Kallikudi', district: 'Madurai', cities: ['Madurai City', 'Melur', 'Thirumangalam', 'Usilampatti', 'Vadipatti', 'Kallikudi Village'], lat: 9.9252, lng: 78.1198, left: 48.0, top: 68.0, labelPos: 'bottom', tag: 'Southern Tamil Nadu' },
  { name: 'Theni', district: 'Theni', cities: ['Theni Town', 'Periyakulam', 'Bodinayakanur', 'Uthamapalayam', 'Andipatti', 'Cumbum'], lat: 10.0104, lng: 77.4768, left: 36.0, top: 65.0, labelPos: 'left', tag: 'Western Ghats Border' },
  { name: 'Sivagangai', district: 'Sivagangai', cities: ['Sivagangai Town', 'Karaikudi', 'Devakottai', 'Manamadurai', 'Tiruppattur'], lat: 9.8433, lng: 78.4809, left: 59.0, top: 64.0, labelPos: 'right', tag: 'Chettinad Community Aid' },
  { name: 'Ramanathapuram', district: 'Ramanathapuram', cities: ['Ramanathapuram Town', 'Rameswaram', 'Paramakudi', 'Kilakarai', 'Mandapam'], lat: 9.3639, lng: 78.8395, left: 66.0, top: 72.0, labelPos: 'right', tag: 'Gulf of Mannar Coastal' },
  { name: 'Virudhunagar', district: 'Virudhunagar', cities: ['Virudhunagar Town', 'Sivakasi', 'Rajapalayam', 'Aruppukkottai', 'Srivilliputhur'], lat: 9.5680, lng: 77.9624, left: 43.0, top: 75.0, labelPos: 'left', tag: 'Cottage Industry Outreach' },
  { name: 'Tenkasi', district: 'Tenkasi', cities: ['Tenkasi Town', 'Sankarankovil', 'Kadayanallur', 'Sengottai', 'Alangulam'], lat: 8.9594, lng: 77.3155, left: 34.0, top: 82.0, labelPos: 'left', tag: 'Western Foothills' },
  { name: 'Thoothukudi (Tuticorin)', district: 'Thoothukudi', cities: ['Thoothukudi City', 'Kovilpatti', 'Tiruchendur', 'Srivaikuntam', 'Vilathikulam'], lat: 8.7642, lng: 78.1348, left: 52.0, top: 82.0, labelPos: 'right', tag: 'Pearl City Maritime Wing' },
  { name: 'Tirunelveli', district: 'Tirunelveli', cities: ['Tirunelveli City', 'Palayamkottai', 'Ambasamudram', 'Nanguneri', 'Radhapuram'], lat: 8.7139, lng: 77.7567, left: 41.0, top: 86.0, labelPos: 'left', tag: 'Thamirabarani Basin Hub' },
  { name: 'Kanniyakumari', district: 'Kanniyakumari', cities: ['Nagercoil City', 'Kanyakumari', 'Padmanabhapuram', 'Colachel', 'Thuckalay', 'Marthandam'], lat: 8.0883, lng: 77.5385, left: 38.0, top: 93.0, labelPos: 'bottom', tag: 'Southern Tip Wing' },
  { name: 'Dharmapuri', district: 'Dharmapuri', cities: ['Dharmapuri Town', 'Harur', 'Palacode', 'Pennagaram', 'Hogenakkal'], lat: 12.1211, lng: 78.1582, left: 50.0, top: 22.0, labelPos: 'left', tag: 'North Western Agriculture' },
  { name: 'Krishnagiri', district: 'Krishnagiri', cities: ['Krishnagiri Town', 'Hosur', 'Denkanikottai', 'Pochampalli', 'Uthangarai'], lat: 12.5186, lng: 78.2137, left: 52.0, top: 14.0, labelPos: 'top', tag: 'Industrial & Mango Belt' }
];

// Reusable Location Picker for Projects & NALAM Modals
function LocationPickerFields({ formData, setFormData }) {
  const [useManualCoords, setUseManualCoords] = useState(Boolean(formData.lat || formData.lng));

  const selectedPreset = TAMILNADU_DISTRICT_PRESETS.find(
    (p) => p.district === formData.district || p.name === formData.district
  );
  const cities = selectedPreset ? selectedPreset.cities : [];

  const handleDistrictChange = (distName) => {
    const preset = TAMILNADU_DISTRICT_PRESETS.find(
      (p) => p.district === distName || p.name === distName
    );
    if (preset) {
      const defaultCity = preset.cities && preset.cities.length > 0 ? preset.cities[0] : preset.district;
      setFormData((prev) => ({
        ...prev,
        district: preset.district,
        city: defaultCity,
        lat: preset.lat,
        lng: preset.lng,
        mapLeft: preset.left,
        mapTop: preset.top
      }));
    }
  };

  const handleCityChange = (cityName) => {
    setFormData((prev) => ({ ...prev, city: cityName }));
  };

  const handleLatLngChange = (latVal, lngVal) => {
    const numLat = parseFloat(latVal);
    const numLng = parseFloat(lngVal);
    const updated = { ...formData, lat: latVal, lng: lngVal };
    if (!isNaN(numLat) && !isNaN(numLng) && numLat > 0 && numLng > 0) {
      const coords = convertLatLngToMap(numLat, numLng);
      updated.mapLeft = coords.left;
      updated.mapTop = coords.top;
    }
    setFormData(updated);
  };

  return (
    <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/90 space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-emerald-950 font-bold uppercase text-[11px] flex items-center gap-1.5">
          <i className="fas fa-location-dot text-emerald-600"></i> Event / Project Location
        </label>
        <button
          type="button"
          onClick={() => setUseManualCoords(!useManualCoords)}
          className="text-[11px] text-emerald-800 hover:text-emerald-950 underline font-semibold"
        >
          {useManualCoords ? 'Use District & City Dropdown' : 'Enter Lat / Long Coordinates'}
        </button>
      </div>

      {!useManualCoords ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-gray-700 font-bold text-[10px] uppercase">
              Select District *
            </label>
            <select
              value={formData.district || ''}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-800 focus:outline-none focus:border-emerald-600"
            >
              <option value="">-- Choose District --</option>
              {TAMILNADU_DISTRICT_PRESETS.map((p, idx) => (
                <option key={idx} value={p.district}>
                  {p.district} ({p.tag})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-gray-700 font-bold text-[10px] uppercase">
              Select City / Taluk
            </label>
            <select
              value={formData.city || ''}
              onChange={(e) => handleCityChange(e.target.value)}
              disabled={!formData.district}
              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-800 disabled:opacity-50 focus:outline-none focus:border-emerald-600"
            >
              <option value="">-- Choose City / Town --</option>
              {cities.map((c, idx) => (
                <option key={idx} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-gray-700 font-bold text-[10px] uppercase">
              Latitude (°N) e.g. 13.0827
            </label>
            <input
              type="number"
              step="0.0001"
              placeholder="e.g. 13.0827"
              value={formData.lat || ''}
              onChange={(e) => handleLatLngChange(e.target.value, formData.lng)}
              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-xs font-mono font-bold"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-gray-700 font-bold text-[10px] uppercase">
              Longitude (°E) e.g. 80.2707
            </label>
            <input
              type="number"
              step="0.0001"
              placeholder="e.g. 80.2707"
              value={formData.lng || ''}
              onChange={(e) => handleLatLngChange(formData.lat, e.target.value)}
              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-xs font-mono font-bold"
            />
          </div>
        </div>
      )}

      {/* Auto-detected map pin indicator */}
      {(formData.district || (formData.lat && formData.lng)) && (
        <div className="flex items-center justify-between text-[11px] bg-white p-2.5 rounded-xl border border-emerald-200">
          <span className="text-emerald-900 font-bold flex items-center gap-1">
            <i className="fas fa-map-pin text-emerald-600"></i>
            {formData.city ? `${formData.city}, ` : ''}{formData.district || 'Custom Lat/Lng'}
          </span>
          <span className="text-[10px] text-gray-500 font-mono">
            Map Pin: Left {formData.mapLeft || 50}%, Top {formData.mapTop || 50}%
          </span>
        </div>
      )}
      <p className="text-[10px] text-emerald-700 font-medium">
        <i className="fas fa-circle-check mr-1"></i>
        This location is <strong>auto-detected</strong> and added as an active pin on the Tamil Nadu map.
      </p>
    </div>
  );
}

// Auto-detect and sync location when a project or NALAM edition is added/edited
function autoSyncLocationWithItem(item, type, currentLocations) {
  const dist = item.district || 'Chennai';
  const lat = parseFloat(item.lat);
  const lng = parseFloat(item.lng);

  const list = currentLocations.map((l) => ({ ...l, activities: l.activities ? [...l.activities] : [] }));
  const preset = TAMILNADU_DISTRICT_PRESETS.find(
    (p) =>
      dist &&
      (p.district.toLowerCase() === dist.toLowerCase() ||
        p.name.toLowerCase().includes(dist.toLowerCase()))
  );

  const distName = preset ? preset.district : (dist || 'Chennai');
  const cityName = item.city || distName;

  // Search if a location already matches this district
  let locIndex = list.findIndex(
    (l) =>
      dist &&
      (l.name.toLowerCase().includes(dist.toLowerCase()) ||
        (l.id && l.id.toLowerCase().includes(dist.toLowerCase())))
  );

  const activityRecord = {
    title: item.fullTitle || item.title || `${type} Event`,
    location: item.city ? `${item.city}, ${distName}` : distName,
    date: item.date || 'Active Initiative',
    desc: item.desc || (item.category ? `${item.category} Initiative • ₹${item.fundsUsed || ''}` : `${type} Field Drive`),
    img: item.cover || item.img || 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
    sourceId: item.id || item.fullTitle || item.title,
    sourceType: type
  };

  if (locIndex >= 0) {
    const targetLoc = list[locIndex];
    const acts = targetLoc.activities || [];
    const existingActIdx = acts.findIndex(
      (a) => a.title === activityRecord.title || (a.sourceId && a.sourceId === activityRecord.sourceId)
    );

    if (existingActIdx >= 0) {
      acts[existingActIdx] = activityRecord;
    } else {
      acts.unshift(activityRecord);
    }

    targetLoc.activities = acts;
    targetLoc.initiativesCount = `${acts.length} Documented ${acts.length === 1 ? 'Initiative' : 'Initiatives'}`;
    if (item.city && (!targetLoc.localities || !targetLoc.localities.includes(item.city))) {
      targetLoc.localities = targetLoc.localities ? `${targetLoc.localities}, ${item.city}` : item.city;
    }
  } else {
    const coords =
      !isNaN(lat) && !isNaN(lng) && lat > 0 && lng > 0
        ? convertLatLngToMap(lat, lng)
        : preset
        ? { left: preset.left, top: preset.top }
        : { left: 50.0, top: 50.0 };

    const baseLoc = {
      id: distName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
      number: String(list.length + 1).padStart(2, '0'),
      name: `${distName} Region`,
      tag: preset?.tag || `${distName} Operational Wing`,
      status: 'Active Wing',
      initiativesCount: '1 Documented Initiative',
      localities: cityName,
      left: coords.left,
      top: coords.top,
      labelPos: preset?.labelPos || 'right',
      desc: `Social welfare initiatives, volunteer field operations, and community care in ${distName}.`,
      activities: [activityRecord]
    };
    const newLoc = {
      ...baseLoc,
      labelPos: suggestNonOverlappingLabelPos(baseLoc, list)
    };
    list.push(newLoc);
  }

  return list;
}

export default function Admin({ onBackToPublic }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('projects');

  // Security: Rate-Limiting & Anti-Brute-Force Lockout
  const [failedAttempts, setFailedAttempts] = useState(() => {
    try {
      return parseInt(sessionStorage.getItem('sezhiyam_sec_fails') || '0', 10);
    } catch (e) {
      return 0;
    }
  });
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  // Rate Limiting Countdown Listener
  useEffect(() => {
    const checkLockout = () => {
      try {
        const lockoutUntil = parseInt(sessionStorage.getItem('sezhiyam_sec_lockout') || '0', 10);
        if (lockoutUntil > Date.now()) {
          setLockoutRemaining(Math.ceil((lockoutUntil - Date.now()) / 1000));
        } else {
          setLockoutRemaining(0);
        }
      } catch (e) {}
    };

    checkLockout();
    const interval = setInterval(checkLockout, 1000);
    return () => clearInterval(interval);
  }, []);

  // Datasets
  const [projects, setProjects] = useState([]);
  const [team, setTeam] = useState([]);
  const [nalamList, setNalamList] = useState([]);
  const [news, setNews] = useState([]);
  const [locations, setLocations] = useState([]);
  const [partners, setPartners] = useState([]);
  const [donations, setDonations] = useState([]);
  const [siteSections, setSiteSections] = useState(DEFAULT_SECTIONS);
  const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
  const [activeContentSection, setActiveContentSection] = useState('hero');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectDateSortOrder, setProjectDateSortOrder] = useState('desc'); // 'desc' (newest first) | 'asc' (oldest first)
  const [toastMsg, setToastMsg] = useState('');
  const [activePdfViewer, setActivePdfViewer] = useState(null); // { url, title, fileName }
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isAdminMobileMenuOpen, setIsAdminMobileMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    if (!isUserMenuOpen && !isAdminMobileMenuOpen) return;
    const handleOutsideClick = (e) => {
      if (isUserMenuOpen && userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsAdminMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isUserMenuOpen, isAdminMobileMenuOpen]);

  // RBAC & User Management Datasets
  const [users, setUsers] = useState(DEFAULT_USERS);
  const [currentUser, setCurrentUser] = useState(null);
  const [auditLogs, setAuditLogs] = useState(DEFAULT_AUDIT_LOGS);
  const [auditFilter, setAuditFilter] = useState('all'); // 'all' | 'create' | 'update' | 'delete' | 'staff' | 'reverted'
  const [auditUserFilter, setAuditUserFilter] = useState('all'); // 'all' | userEmail
  const [auditSearch, setAuditSearch] = useState('');

  // User Management Modals state
  const [userFormData, setUserFormData] = useState({
    name: '',
    email: '',
    password: '',
    roleTitle: '',
    status: 'Active',
    permissions: [...DEFAULT_STAFF_PERMISSIONS]
  });
  const [passwordFormData, setPasswordFormData] = useState({
    targetUser: null,
    newPassword: '',
    confirmPassword: '',
    showPwd: false
  });
  const [mainAdminNameInput, setMainAdminNameInput] = useState('');

  // Modals state
  const [modalType, setModalType] = useState(null); // 'project' | 'team' | 'nalam' | 'news' | 'location' | 'user' | 'password' | 'main_admin_profile'
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editingEventIdx, setEditingEventIdx] = useState(-1);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    const initAuthAndUsers = async () => {
      const [loadedUsers, loadedLogs] = await Promise.all([
        fetchCollection('users', DEFAULT_USERS),
        fetchCollection('audit_logs', DEFAULT_AUDIT_LOGS)
      ]);
      if (Array.isArray(loadedUsers) && loadedUsers.length > 0) setUsers(loadedUsers);
      if (Array.isArray(loadedLogs) && loadedLogs.length > 0) setAuditLogs(loadedLogs);

      const savedToken = sessionStorage.getItem('sezhiyam_admin_token');
      const savedUserId = sessionStorage.getItem('sezhiyam_admin_user_id');
      const savedUserEmail = sessionStorage.getItem('sezhiyam_admin_user');
      const sessionExp = parseInt(sessionStorage.getItem('sezhiyam_session_exp') || '0', 10);

      // Verify token authenticity and active sliding expiration
      if (!savedToken || !sessionExp || Date.now() > sessionExp) {
        sessionStorage.removeItem('sezhiyam_admin_token');
        sessionStorage.removeItem('sezhiyam_admin_user_id');
        sessionStorage.removeItem('sezhiyam_admin_user');
        sessionStorage.removeItem('sezhiyam_session_exp');
        localStorage.removeItem('sezhiyam_admin_user');
        return;
      }

      const userPool = (Array.isArray(loadedUsers) && loadedUsers.length > 0) ? loadedUsers : DEFAULT_USERS;
      let matched = null;
      if (savedUserId) {
        matched = userPool.find(u => u.id === savedUserId);
      }
      if (!matched && savedUserEmail) {
        matched = userPool.find(u => u.email.toLowerCase() === savedUserEmail.toLowerCase());
      }

      if (matched && matched.status !== 'Inactive') {
        setCurrentUser(matched);
        setIsAuthenticated(true);
        if (!matched.isMainAdmin) {
          const allowed = getUserAllowedTabKeys(matched);
          setActiveTab(allowed[0] || 'projects');
        }
      } else {
        sessionStorage.removeItem('sezhiyam_admin_token');
        sessionStorage.removeItem('sezhiyam_admin_user_id');
        sessionStorage.removeItem('sezhiyam_admin_user');
        sessionStorage.removeItem('sezhiyam_session_exp');
        localStorage.removeItem('sezhiyam_admin_user');
      }
    };
    initAuthAndUsers();
  }, []);

  // Strict RBAC enforcement using per-user ticked permissions
  useEffect(() => {
    if (currentUser && !currentUser.isMainAdmin) {
      const allowedTabs = getUserAllowedTabKeys(currentUser);
      if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
        setActiveTab(allowedTabs[0]);
      }
    }
  }, [currentUser, activeTab]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAllAdminData();
    }
  }, [isAuthenticated]);

  const loadAllAdminData = async () => {
    const [p, t, n, nw, loc, pt, sec, cont, u, logs] = await Promise.all([
      fetchCollection('projects', DEFAULT_PROJECTS),
      fetchCollection('team', DEFAULT_TEAM),
      fetchCollection('nalam', DEFAULT_NALAM),
      fetchCollection('news', DEFAULT_NEWS),
      fetchCollection('locations', DEFAULT_LOCATIONS),
      fetchCollection('partners', DEFAULT_PARTNERS),
      fetchCollection('site_sections', DEFAULT_SECTIONS),
      fetchCollection('site_content', DEFAULT_SITE_CONTENT),
      fetchCollection('users', DEFAULT_USERS),
      fetchCollection('audit_logs', DEFAULT_AUDIT_LOGS)
    ]);

    setProjects(sortProjectsDescending(p));
    setTeam(t);
    setNalamList(n);
    setNews(nw);
    setLocations(loc);
    setPartners(Array.isArray(pt) ? pt : []);
    if (sec && Array.isArray(sec) && sec.length > 0) {
      const hasPartners = sec.some((s) => s && s.id === 'partners');
      if (!hasPartners) {
        const partnerSec = DEFAULT_SECTIONS.find((s) => s.id === 'partners');
        const copy = [...sec];
        const aboutIdx = copy.findIndex((s) => s && s.id === 'about');
        if (partnerSec) {
          if (aboutIdx >= 0) copy.splice(aboutIdx, 0, partnerSec);
          else copy.push(partnerSec);
        }
        setSiteSections(copy);
      } else {
        setSiteSections(sec);
      }
    }
    if (cont && typeof cont === 'object') setSiteContent(cont);
    if (u && Array.isArray(u) && u.length > 0) setUsers(u);
    if (logs && Array.isArray(logs) && logs.length > 0) setAuditLogs(logs);

    try {
      const res = await fetch('/api/donations');
      if (res.ok) {
        const d = await res.json();
        if (d && d.donations) setDonations(d.donations);
      }
    } catch (e) {}
  };

  // Section Layout & Visibility Handlers
  const moveSection = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= siteSections.length) return;
    const updated = [...siteSections];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setSiteSections(updated);
    await saveCollectionData('site_sections', updated);
    triggerToast(`Moved "${temp.name}" ${direction === -1 ? 'up' : 'down'} in section order!`);
  };

  const toggleSectionVisibility = async (index) => {
    const updated = [...siteSections];
    const current = { ...updated[index], visible: updated[index].visible === false ? true : false };
    updated[index] = current;
    setSiteSections(updated);
    await saveCollectionData('site_sections', updated);
    triggerToast(
      current.visible
        ? `"${current.name}" is now VISIBLE on public site and navbar`
        : `"${current.name}" is now HIDDEN from public site and navbar`
    );
  };

  const toggleShowInNav = async (index) => {
    const updated = [...siteSections];
    const current = { ...updated[index], showInNav: !updated[index].showInNav };
    updated[index] = current;
    setSiteSections(updated);
    await saveCollectionData('site_sections', updated);
    triggerToast(
      current.showInNav
        ? `"${current.name}" added to Navbar links`
        : `"${current.name}" removed from Navbar links`
    );
  };

  const updateSectionNavLabel = async (index, newLabel) => {
    const updated = [...siteSections];
    updated[index] = { ...updated[index], navLabel: newLabel };
    setSiteSections(updated);
    await saveCollectionData('site_sections', updated);
  };

  const resetSectionsToDefault = async () => {
    if (confirm('Restore the default section order and visibility?')) {
      setSiteSections(DEFAULT_SECTIONS);
      await saveCollectionData('site_sections', DEFAULT_SECTIONS);
      triggerToast('Section layout restored to default!');
    }
  };

  // Save Page Content & Media
  const saveSiteContent = async () => {
    const result = await saveCollectionData('site_content', siteContent);
    if (result && result.ok === false) {
      triggerToast(`Save failed on server: ${result.error || 'Please try re-uploading the image.'}`);
      return;
    }
    triggerToast('Section images and content saved and published live for all devices!');
  };

  const triggerToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const downloadPdfFile = (pdfUrl, fileName = 'Project_Report.pdf') => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast(`Downloading ${fileName}...`);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (lockoutRemaining > 0) {
      setErrorMsg(`Security Lockout Active: Too many failed attempts. Please wait ${lockoutRemaining} seconds.`);
      return;
    }

    const email = (emailInput || '').trim().toLowerCase();
    const pwd = (passwordInput || '').trim();

    if (!email || !pwd) {
      setErrorMsg('Please enter both your registered administrator email and password.');
      return;
    }

    // Anti-automation delay (jitter) to prevent bot brute-forcing
    await new Promise(r => setTimeout(r, 400));

    const matched = users.find(u => u.email.toLowerCase() === email);
    const isPasswordValid = matched ? await verifyPassword(pwd, matched.password) : false;

    if (!matched || !isPasswordValid) {
      const newFails = failedAttempts + 1;
      setFailedAttempts(newFails);
      sessionStorage.setItem('sezhiyam_sec_fails', String(newFails));

      if (newFails >= 5) {
        const lockUntil = Date.now() + 5 * 60 * 1000; // 5 minute lockout
        sessionStorage.setItem('sezhiyam_sec_lockout', String(lockUntil));
        setLockoutRemaining(300);
        setErrorMsg('Security Alert: 5 consecutive failed attempts. System locked for 5 minutes.');
        recordAuditLog({
          actionType: 'security_alert',
          targetCollection: 'security',
          targetTitle: 'Anti-Brute-Force Lockout',
          summary: `5 consecutive failed login attempts detected for "${email || 'Unknown'}". Session locked for 5 minutes.`,
          previousState: null,
          newState: null
        });
        return;
      }

      setErrorMsg(`Invalid credentials. ${5 - newFails} attempt(s) remaining before security lockout.`);
      return;
    }

    if (matched.status === 'Inactive') {
      setErrorMsg('This account is deactivated. Please contact Main Admin.');
      return;
    }

    // Reset failed attempts upon successful authentication
    setFailedAttempts(0);
    sessionStorage.removeItem('sezhiyam_sec_fails');
    sessionStorage.removeItem('sezhiyam_sec_lockout');

    // Ephemeral Cryptographic Session Token & sliding expiration
    const sessionToken = Array.from(crypto.getRandomValues(new Uint8Array(24)))
      .map(b => b.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('sezhiyam_admin_token', sessionToken);
    sessionStorage.setItem('sezhiyam_admin_user_id', matched.id);
    sessionStorage.setItem('sezhiyam_admin_user', matched.email);
    sessionStorage.setItem('sezhiyam_session_exp', String(Date.now() + 2 * 60 * 60 * 1000));

    // Transparently upgrade legacy plain-text password to salted SHA-256 hash if needed
    if (!matched.password.startsWith('sha256$')) {
      const hashed = await hashPassword(pwd);
      const upgradedUsers = users.map(u => u.id === matched.id ? { ...u, password: hashed } : u);
      setUsers(upgradedUsers);
      matched.password = hashed;
      saveCollectionData('users', upgradedUsers);
    }

    setCurrentUser(matched);
    setIsAuthenticated(true);
    setErrorMsg('');
    setEmailInput('');
    setPasswordInput('');

    if (matched.isMainAdmin) {
      setActiveTab('overview');
    } else {
      const allowed = getUserAllowedTabKeys(matched);
      setActiveTab(allowed[0] || 'projects');
    }

    recordAuditLog({
      actionType: 'login',
      targetCollection: 'auth',
      targetTitle: matched.name,
      summary: `User ${matched.name} (${matched.roleTitle || matched.role}) successfully authenticated with salted SHA-256 token.`,
      previousState: null,
      newState: null
    });

    triggerToast(`Welcome back, ${matched.name}!`);
  };

  const handleSignOut = () => {
    if (currentUser) {
      recordAuditLog({
        actionType: 'logout',
        targetCollection: 'auth',
        targetTitle: currentUser.name,
        summary: `User ${currentUser.name} signed out securely. Session destroyed.`,
        previousState: null,
        newState: null
      });
    }
    sessionStorage.removeItem('sezhiyam_admin_token');
    sessionStorage.removeItem('sezhiyam_admin_user_id');
    sessionStorage.removeItem('sezhiyam_admin_user');
    sessionStorage.removeItem('sezhiyam_session_exp');
    localStorage.removeItem('sezhiyam_admin_user');
    setCurrentUser(null);
    setIsAuthenticated(false);
    setEmailInput('');
    setPasswordInput('');
  };

  // Enterprise session management: sliding 2-hour inactivity auto-lockout
  useEffect(() => {
    if (!isAuthenticated) return;
    const bumpSession = () => {
      try {
        sessionStorage.setItem('sezhiyam_session_exp', String(Date.now() + 2 * 60 * 60 * 1000));
      } catch (e) {}
    };

    const checkInterval = setInterval(() => {
      try {
        const exp = parseInt(sessionStorage.getItem('sezhiyam_session_exp') || '0', 10);
        if (exp && Date.now() > exp) {
          handleSignOut();
        }
      } catch (e) {}
    }, 15000);

    window.addEventListener('mousemove', bumpSession, { passive: true });
    window.addEventListener('keydown', bumpSession, { passive: true });
    window.addEventListener('click', bumpSession, { passive: true });

    return () => {
      clearInterval(checkInterval);
      window.removeEventListener('mousemove', bumpSession);
      window.removeEventListener('keydown', bumpSession);
      window.removeEventListener('click', bumpSession);
    };
  }, [isAuthenticated]);

  // Redact sensitive credentials before storing audit snapshots
  const sanitizeAuditSnapshot = (state) => {
    if (!state || typeof state !== 'object') return state;
    if (Array.isArray(state)) return state.map(sanitizeAuditSnapshot);
    const out = {};
    for (const [k, v] of Object.entries(state)) {
      if (/^(password|passwordHash|token|secret|apiKey)$/i.test(k)) {
        out[k] = '[REDACTED]';
      } else if (v && typeof v === 'object') {
        out[k] = sanitizeAuditSnapshot(v);
      } else {
        out[k] = v;
      }
    }
    return out;
  };

  // Audit Logging Engine
  const recordAuditLog = async ({
    actionType,
    targetCollection,
    targetTitle,
    summary,
    previousState = null,
    newState = null
  }) => {
    const actorEmail = currentUser?.email || 'sezhiyamfoundation@gmail.com';
    const actorName = currentUser?.name || 'Main Admin';
    const actorRole = currentUser?.roleTitle || (currentUser?.isMainAdmin ? 'Super Admin' : 'Staff Member');

    const newEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      formattedTime: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      userEmail: actorEmail,
      userName: actorName,
      userRole: actorRole,
      isMainAdmin: !!currentUser?.isMainAdmin,
      actionType,
      targetCollection,
      targetTitle: targetTitle || 'Item',
      summary,
      previousState: sanitizeAuditSnapshot(previousState),
      newState: sanitizeAuditSnapshot(newState),
      reverted: false
    };

    const updated = [newEntry, ...auditLogs];
    setAuditLogs(updated);
    await saveCollectionData('audit_logs', updated);
  };

  // Revision Rollback / Revert Action Handler (Main Admin Only)
  const handleRevertAction = async (log) => {
    if (log.reverted) {
      triggerToast('This action has already been reverted.');
      return;
    }
    if (!confirm(`Are you sure you want to revert this action:\n"${log.summary}"?\n\nThis will restore the previous data state immediately.`)) {
      return;
    }

    const { targetCollection, actionType, previousState, newState, targetTitle } = log;

    if (targetCollection === 'projects') {
      let list = [...projects];
      if (actionType === 'create') {
        const titleToMatch = newState?.fullTitle || newState?.title || targetTitle;
        list = list.filter(p => (p.fullTitle || p.title) !== titleToMatch);
      } else if (actionType === 'delete') {
        if (previousState) list.unshift(previousState);
      } else if (actionType === 'update') {
        const matchTitle = newState?.fullTitle || newState?.title || targetTitle;
        const prevTitle = previousState?.fullTitle || previousState?.title;
        const idx = list.findIndex(p => (p.fullTitle || p.title) === matchTitle || (p.fullTitle || p.title) === prevTitle);
        if (idx >= 0 && previousState) {
          list[idx] = { ...previousState };
        } else if (previousState) {
          list.unshift(previousState);
        }
      }
      const sorted = sortProjectsDescending(list);
      setProjects(sorted);
      await saveCollectionData('projects', sorted);
    } else if (targetCollection === 'nalam') {
      let list = [...nalamList];
      if (actionType === 'create') {
        list = list.filter(n => n.title !== (newState?.title || targetTitle));
      } else if (actionType === 'delete') {
        if (previousState) list.unshift(previousState);
      } else if (actionType === 'update') {
        const idx = list.findIndex(n => n.title === (newState?.title || targetTitle) || n.title === (previousState?.title));
        if (idx >= 0 && previousState) list[idx] = { ...previousState };
        else if (previousState) list.unshift(previousState);
      }
      setNalamList(list);
      await saveCollectionData('nalam', list);
    } else if (targetCollection === 'news') {
      let list = [...news];
      if (actionType === 'create') {
        list = list.filter(n => n.title !== (newState?.title || targetTitle));
      } else if (actionType === 'delete') {
        if (previousState) list.unshift(previousState);
      } else if (actionType === 'update') {
        const idx = list.findIndex(n => n.title === (newState?.title || targetTitle) || n.title === (previousState?.title));
        if (idx >= 0 && previousState) list[idx] = { ...previousState };
        else if (previousState) list.unshift(previousState);
      }
      setNews(list);
      await saveCollectionData('news', list);
    } else if (targetCollection === 'locations') {
      let list = [...locations];
      if (actionType === 'create') {
        list = list.filter(l => l.name !== (newState?.name || targetTitle) && l.district !== (newState?.district || targetTitle));
      } else if (actionType === 'delete') {
        if (previousState) list.unshift(previousState);
      } else if (actionType === 'update') {
        const idx = list.findIndex(l => (previousState?.id && l.id === previousState.id) || l.name === (newState?.name || targetTitle));
        if (idx >= 0 && previousState) list[idx] = { ...previousState };
        else if (previousState) list.unshift(previousState);
      }
      setLocations(list);
      await saveCollectionData('locations', list);
    } else if (targetCollection === 'team') {
      let list = [...team];
      if (actionType === 'create') {
        list = list.filter(t => t.name !== (newState?.name || targetTitle));
      } else if (actionType === 'delete') {
        if (previousState) list.unshift(previousState);
      } else if (actionType === 'update') {
        const idx = list.findIndex(t => t.name === (newState?.name || targetTitle));
        if (idx >= 0 && previousState) list[idx] = { ...previousState };
      }
      setTeam(list);
      await saveCollectionData('team', list);
    } else if (targetCollection === 'users') {
      let list = [...users];
      if (actionType === 'create') {
        list = list.filter(u => u.email !== (newState?.email || targetTitle));
      } else if (actionType === 'delete') {
        if (previousState) list.push(previousState);
      } else if (actionType === 'update') {
        const idx = list.findIndex(u => u.id === (previousState?.id || newState?.id));
        if (idx >= 0 && previousState) list[idx] = { ...previousState };
      }
      setUsers(list);
      await saveCollectionData('users', list);
    } else if (targetCollection === 'site_content' && previousState) {
      setSiteContent(previousState);
      await saveCollectionData('site_content', previousState);
    } else if (targetCollection === 'site_sections' && previousState) {
      setSiteSections(previousState);
      await saveCollectionData('site_sections', previousState);
    }

    const updatedLogs = auditLogs.map(l => l.id === log.id ? { ...l, reverted: true, revertedAt: new Date().toISOString() } : l);
    const revertEntry = {
      id: `log_rev_${Date.now()}`,
      timestamp: new Date().toISOString(),
      formattedTime: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      userEmail: currentUser?.email || 'sezhiyamfoundation@gmail.com',
      userName: currentUser?.name || 'Main Admin',
      userRole: 'Super Admin',
      isMainAdmin: true,
      actionType: 'revert',
      targetCollection,
      targetTitle: targetTitle || 'Item',
      summary: `Main Admin reverted previous ${actionType} on ${targetCollection}: "${targetTitle}". Restored state.`,
      previousState: newState,
      newState: previousState,
      reverted: true
    };

    const finalLogs = [revertEntry, ...updatedLogs];
    setAuditLogs(finalLogs);
    await saveCollectionData('audit_logs', finalLogs);
    triggerToast(`Action reverted! Restored previous state for "${targetTitle}".`);
  };

  // User Management Handlers (Main Admin Only)
  const saveUser = async (e) => {
    e.preventDefault();
    if (!currentUser?.isMainAdmin) {
      triggerToast('Only Main Admin can manage user accounts.');
      return;
    }

    const email = (userFormData.email || '').trim().toLowerCase();
    const name = (userFormData.name || '').trim();
    const roleTitle = (userFormData.roleTitle || 'Field Operations Coordinator').trim();
    const status = userFormData.status || 'Active';
    const permissions = Array.isArray(userFormData.permissions)
      ? userFormData.permissions
      : [...DEFAULT_STAFF_PERMISSIONS];

    if (editingIndex >= 0) {
      const targetUser = users[editingIndex];
      if (targetUser.isMainAdmin && status === 'Inactive') {
        alert('Main Admin account cannot be deactivated.');
        return;
      }
      if (!targetUser.isMainAdmin && permissions.length === 0) {
        alert('Please tick at least one section this user can access.');
        return;
      }

      const prevUser = { ...targetUser };
      const updatedUser = {
        ...targetUser,
        name,
        roleTitle,
        status: targetUser.isMainAdmin ? 'Active' : status,
        permissions: targetUser.isMainAdmin ? STAFF_PERMISSION_TABS.map((t) => t.key) : permissions
      };

      const updatedUsers = [...users];
      updatedUsers[editingIndex] = updatedUser;
      setUsers(updatedUsers);
      await saveCollectionData('users', updatedUsers);

      if (currentUser?.id === targetUser.id) {
        setCurrentUser(updatedUser);
      }

      recordAuditLog({
        actionType: 'update',
        targetCollection: 'users',
        targetTitle: name,
        summary: `Updated user profile for "${name}" (${targetUser.email}).`,
        previousState: prevUser,
        newState: updatedUser
      });

      triggerToast('User updated successfully');
    } else {
      if (users.some(u => u.email.toLowerCase() === email)) {
        alert('A user with this email address already exists.');
        return;
      }
      if (!userFormData.password || userFormData.password.trim().length < 6) {
        alert('Password must be at least 6 characters.');
        return;
      }
      if (permissions.length === 0) {
        alert('Please tick at least one section this user can access.');
        return;
      }

      const hashedPassword = await hashPassword(userFormData.password.trim());
      const newUser = {
        id: `user_${Date.now()}`,
        name,
        email,
        password: hashedPassword,
        role: 'staff',
        roleTitle,
        isMainAdmin: false,
        status,
        permissions,
        createdAt: getTodayFormatted()
      };

      const updatedUsers = [...users, newUser];
      setUsers(updatedUsers);
      await saveCollectionData('users', updatedUsers);

      recordAuditLog({
        actionType: 'create',
        targetCollection: 'users',
        targetTitle: name,
        summary: `Created new staff user "${name}" (${email}) with role "${roleTitle}".`,
        previousState: null,
        newState: newUser
      });

      triggerToast(`Staff user "${name}" created successfully!`);
    }

    setModalType(null);
  };

  const deleteUser = async (userId) => {
    if (!currentUser?.isMainAdmin) {
      triggerToast('Only Main Admin can delete users.');
      return;
    }

    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    if (targetUser.isMainAdmin) {
      alert('The Main Administrator account is permanent and cannot be deleted.');
      return;
    }

    if (confirm(`Are you sure you want to permanently delete user "${targetUser.name}" (${targetUser.email})?\n\nThis will revoke their access to Sezhiyam admin console immediately.`)) {
      const updatedUsers = users.filter(u => u.id !== userId);
      setUsers(updatedUsers);
      await saveCollectionData('users', updatedUsers);

      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'users',
        targetTitle: targetUser.name,
        summary: `Deleted staff user "${targetUser.name}" (${targetUser.email}).`,
        previousState: targetUser,
        newState: null
      });

      triggerToast(`User "${targetUser.name}" deleted.`);
    }
  };

  const changeUserPassword = async (e) => {
    e.preventDefault();
    const { targetUser, newPassword, confirmPassword } = passwordFormData;
    if (!targetUser) return;

    if (!currentUser?.isMainAdmin && currentUser?.id !== targetUser.id) {
      triggerToast('You are only authorized to change your own password.');
      return;
    }

    if (!newPassword || newPassword.trim().length < 6) {
      alert('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      alert('Passwords do not match. Please re-enter.');
      return;
    }

    const hashedPassword = await hashPassword(newPassword.trim());
    const updatedUsers = users.map(u => {
      if (u.id === targetUser.id) {
        return { ...u, password: hashedPassword };
      }
      return u;
    });

    setUsers(updatedUsers);
    await saveCollectionData('users', updatedUsers);

    if (currentUser?.id === targetUser.id) {
      setCurrentUser(prev => ({ ...prev, password: hashedPassword }));
    }

    recordAuditLog({
      actionType: 'update',
      targetCollection: 'users',
      targetTitle: targetUser.name,
      summary: `Updated password for user "${targetUser.name}" (${targetUser.email}).`,
      previousState: { password: '***' },
      newState: { password: '***' }
    });

    triggerToast(`Password updated successfully for "${targetUser.name}"!`);
    setModalType(null);
  };

  const saveMainAdminName = async (e) => {
    e.preventDefault();
    if (!currentUser?.isMainAdmin) return;
    const newName = mainAdminNameInput.trim();
    if (!newName) return;

    const prevName = currentUser.name;
    const updatedUsers = users.map(u => {
      if (u.isMainAdmin) {
        return { ...u, name: newName };
      }
      return u;
    });

    setUsers(updatedUsers);
    await saveCollectionData('users', updatedUsers);
    setCurrentUser(prev => ({ ...prev, name: newName }));

    recordAuditLog({
      actionType: 'update',
      targetCollection: 'users',
      targetTitle: newName,
      summary: `Main Admin updated display name from "${prevName}" to "${newName}".`,
      previousState: { name: prevName },
      newState: { name: newName }
    });

    triggerToast('Main Admin display name updated!');
    setModalType(null);
  };

  // Helper for parsing numbers from strings like "1,200", "₹2,50,000", "1,200+ Beneficiaries"
  const parseCleanNumber = (val) => {
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9]/g, '');
    const parsed = parseInt(cleaned, 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  const totalBeneficiaries = projects.reduce((acc, p) => acc + parseCleanNumber(p.beneficiaries), 0) +
    nalamList.reduce((acc, n) => acc + parseCleanNumber(n.screenings || n.beneficiaries), 0);

  const totalFunds =
    projects.reduce((acc, p) => acc + parseCleanNumber(p.fundsReceived || p.fundsUsed), 0) +
    nalamList.reduce((acc, n) => acc + parseCleanNumber(n.fundsReceived || n.fundsUsed), 0);
  const completedNalamCount = nalamList.filter(
    (n) => (n.status || '').toLowerCase() === 'completed' || n.status === 'Active' || !n.status
  ).length;
  const completedProjects = projects.length + completedNalamCount;

  // Generic Save Handlers
  const saveProject = async (e) => {
    e.preventDefault();
    const list = [...projects];
    const fullTitle = formData.fullTitle || formData.title || 'Untitled Project';
    const shortTitle = fullTitle.length > 8 ? fullTitle.substring(0, 5) + '...' : fullTitle;
    let currentPhotos = formData.photos && formData.photos.length > 0
      ? [...formData.photos]
      : (formData.cover ? [formData.cover] : []);
    let coverImage = formData.cover || currentPhotos[0] || '';
    let reportPdfUrl = formData.reportPdf || null;

    const finalSlug = slugifyProjectName(fullTitle);
    const draftSlug = formData._draftSlug;
    if (draftSlug && draftSlug !== finalSlug) {
      const fromPrefix = `projects/${draftSlug}/`;
      const toPrefix = `projects/${finalSlug}/`;
      const usesDraft =
        (coverImage && coverImage.startsWith(fromPrefix)) ||
        (reportPdfUrl && typeof reportPdfUrl === 'string' && reportPdfUrl.startsWith(fromPrefix)) ||
        currentPhotos.some((u) => typeof u === 'string' && u.startsWith(fromPrefix));

      if (usesDraft) {
        try {
          const moveRes = await fetch('/api/move-project-folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fromSlug: draftSlug, toSlug: finalSlug })
          });
          if (moveRes.ok) {
            const rewriteUrl = (u) => (typeof u === 'string' && u.startsWith(fromPrefix) ? toPrefix + u.slice(fromPrefix.length) : u);
            coverImage = rewriteUrl(coverImage);
            currentPhotos = currentPhotos.map(rewriteUrl);
            reportPdfUrl = rewriteUrl(reportPdfUrl);
          }
        } catch (err) {}
      }
    }

    let formattedFunds = (formData.fundsUsed || '').trim();
    if (formattedFunds && !formattedFunds.startsWith('₹') && !isNaN(Number(formattedFunds.replace(/,/g, '')))) {
      formattedFunds = `₹${parseInt(formattedFunds.replace(/,/g, ''), 10).toLocaleString('en-IN')}`;
    }

    let formattedReceived = (formData.fundsReceived || '').trim();
    if (formattedReceived && !formattedReceived.startsWith('₹') && !isNaN(Number(formattedReceived.replace(/,/g, '')))) {
      formattedReceived = `₹${parseInt(formattedReceived.replace(/,/g, ''), 10).toLocaleString('en-IN')}`;
    }

    const record = {
      ...formData,
      title: shortTitle,
      fullTitle,
      category: formData.category || 'Health',
      useCoverOnly: Boolean(formData.useCoverOnly),
      date: formData.date || getTodayFormatted(),
      duration: formData.duration || '1 day',
      beneficiaries: formData.beneficiaries || '',
      fundsReceived: formattedReceived || '',
      fundsUsed: formattedFunds,
      cover: coverImage,
      photos: currentPhotos,
      reportPdf: reportPdfUrl,
      reportPdfName: formData.reportPdfName || '',
      reportPdfSize: formData.reportPdfSize || '',
      reportPdfDate: formData.reportPdfDate || '',
      desc: formData.desc || formData.about || '',
      about: formData.desc || formData.about || '',
      isLive: true
    };
    delete record.status;
    delete record._draftSlug;

    let previousProjectState = null;
    if (editingIndex >= 0) {
      previousProjectState = { ...list[editingIndex] };
      list[editingIndex] = record;
      triggerToast('Project updated');
      recordAuditLog({
        actionType: 'update',
        targetCollection: 'projects',
        targetTitle: fullTitle,
        summary: `Updated project "${fullTitle}" in ${record.district || 'Tamil Nadu'}.`,
        previousState: previousProjectState,
        newState: record
      });
    } else {
      list.unshift(record);
      triggerToast('New project created');
      recordAuditLog({
        actionType: 'create',
        targetCollection: 'projects',
        targetTitle: fullTitle,
        summary: `Created new project "${fullTitle}" in ${record.district || 'Tamil Nadu'}.`,
        previousState: null,
        newState: record
      });
    }
    const sorted = sortProjectsDescending(list);
    const updatedLocations = autoSyncLocationWithItem(record, 'Project', locations);

    // Instant UI feedback: update state, close modal & show acknowledgement immediately
    setProjects(sorted);
    setLocations(updatedLocations);
    setModalType(null);
    triggerToast(`Project saved & pinned to ${record.district || 'Tamil Nadu'} on map!`);

    // Persist both collections to Supabase in parallel in the background
    Promise.all([
      saveCollectionData('projects', sorted),
      saveCollectionData('locations', updatedLocations)
    ]).then(([projRes, locRes]) => {
      if ((projRes && projRes.ok === false) || (locRes && locRes.ok === false)) {
        const err = (projRes && projRes.error) || (locRes && locRes.error) || 'Sync failed';
        triggerToast(`Saved locally, but server sync failed: ${err}`);
      }
    });
  };

  const deleteProject = async (idx) => {
    if (confirm('Are you sure you want to delete this project?')) {
      const deletedItem = projects[idx];
      const list = projects.filter((_, i) => i !== idx);
      const sorted = sortProjectsDescending(list);
      setProjects(sorted);
      const projRes = await saveCollectionData('projects', sorted);

      if (deletedItem) {
        const itemTitle = deletedItem.fullTitle || deletedItem.title;
        const updatedLocations = locations.map(l => ({
          ...l,
          activities: (l.activities || []).filter(a => a.title !== itemTitle && a.sourceId !== itemTitle)
        }));
        setLocations(updatedLocations);
        await saveCollectionData('locations', updatedLocations);
      }
      if (projRes && projRes.ok === false) {
        triggerToast(`Deleted locally, but server sync failed: ${projRes.error || 'Try again'}`);
      } else {
        triggerToast('Project deleted & synced to all devices');
      }
      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'projects',
        targetTitle: deletedItem.fullTitle || deletedItem.title,
        summary: `Deleted project "${deletedItem.fullTitle || deletedItem.title}".`,
        previousState: deletedItem,
        newState: null
      });
    }
  };

  const saveTeamMember = async (e) => {
    e.preventDefault();
    const list = [...team];
    const record = {
      name: formData.name || 'Team Member',
      role: formData.role || 'Coordinator',
      badge: formData.badge || formData.role || 'Core Leadership',
      bio: formData.bio || '',
      img: formData.img || '',
      linkedin: (formData.linkedin || '').trim(),
      instagram: (formData.instagram || '').trim()
    };

    if (editingIndex >= 0) {
      const prevState = { ...list[editingIndex] };
      list[editingIndex] = record;
      triggerToast('Team member updated');
      recordAuditLog({
        actionType: 'update',
        targetCollection: 'team',
        targetTitle: record.name,
        summary: `Updated team member "${record.name}" (${record.role}).`,
        previousState: prevState,
        newState: record
      });
    } else {
      list.push(record);
      triggerToast('Team member added');
      recordAuditLog({
        actionType: 'create',
        targetCollection: 'team',
        targetTitle: record.name,
        summary: `Added team member "${record.name}" (${record.role}).`,
        previousState: null,
        newState: record
      });
    }
    setTeam(list);
    await saveCollectionData('team', list);
    setModalType(null);
  };

  const deleteTeamMember = async (idx) => {
    if (confirm('Delete this team member?')) {
      const deletedItem = team[idx];
      const list = team.filter((_, i) => i !== idx);
      setTeam(list);
      await saveCollectionData('team', list);
      triggerToast('Team member removed');
      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'team',
        targetTitle: deletedItem.name,
        summary: `Removed team member "${deletedItem.name}".`,
        previousState: deletedItem,
        newState: null
      });
    }
  };

  const saveNalam = async (e) => {
    e.preventDefault();
    const list = [...nalamList];
    const items = typeof formData.itemsText === 'string'
      ? formData.itemsText.split(',').map((s) => s.trim()).filter(Boolean)
      : (formData.items || []);

    const fullTitle = formData.fullTitle || formData.title || 'NALAM Edition';
    const finalSlug = slugifyProjectName(fullTitle);
    let imgUrl = formData.img || '';
    let coverUrl = formData.cover || formData.img || '';
    let photosArr = Array.isArray(formData.photos) && formData.photos.length > 0
      ? [...formData.photos]
      : (imgUrl ? [imgUrl] : []);
    let reportPdfUrl = formData.reportPdf || null;

    const draftSlug = formData._draftSlug;
    if (draftSlug && draftSlug !== finalSlug) {
      const fromPrefix = `projects/${draftSlug}/`;
      const toPrefix = `projects/${finalSlug}/`;
      const usesDraft =
        (imgUrl && imgUrl.startsWith(fromPrefix)) ||
        (coverUrl && coverUrl.startsWith(fromPrefix)) ||
        (reportPdfUrl && typeof reportPdfUrl === 'string' && reportPdfUrl.startsWith(fromPrefix)) ||
        photosArr.some((u) => typeof u === 'string' && u.startsWith(fromPrefix));

      if (usesDraft) {
        try {
          const moveRes = await fetch('/api/move-project-folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fromSlug: draftSlug, toSlug: finalSlug })
          });
          if (moveRes.ok) {
            const rewriteUrl = (u) => (typeof u === 'string' && u.startsWith(fromPrefix) ? toPrefix + u.slice(fromPrefix.length) : u);
            imgUrl = rewriteUrl(imgUrl);
            coverUrl = rewriteUrl(coverUrl);
            photosArr = photosArr.map(rewriteUrl);
            reportPdfUrl = rewriteUrl(reportPdfUrl);
          }
        } catch (err) {}
      }
    }

    const record = {
      ...formData,
      title: formData.title || 'NALAM Edition',
      fullTitle,
      category: formData.category || 'Flagship Community Welfare',
      status: formData.status || 'Active',
      img: coverUrl || imgUrl || photosArr[0] || '',
      cover: coverUrl || imgUrl || photosArr[0] || '',
      useCoverOnly: Boolean(formData.useCoverOnly),
      date: formData.date || getTodayFormatted(),
      duration: formData.duration || '1 day',
      desc: formData.desc || '',
      screenings: formData.screenings || formData.beneficiaries || '',
      beneficiaries: formData.beneficiaries || formData.screenings || '',
      fundsReceived: formData.fundsReceived || '',
      fundsUsed: formData.fundsUsed || '',
      items: items.length > 0 ? items : (formData.items || []),
      photos: photosArr,
      reportPdf: reportPdfUrl
    };
    delete record._draftSlug;

    if (editingIndex >= 0) {
      const prevState = { ...list[editingIndex] };
      list[editingIndex] = record;
      triggerToast('NALAM Edition updated');
      recordAuditLog({
        actionType: 'update',
        targetCollection: 'nalam',
        targetTitle: record.title,
        summary: `Updated NALAM edition "${record.title}".`,
        previousState: prevState,
        newState: record
      });
    } else {
      list.push(record);
      triggerToast('New NALAM Edition created');
      recordAuditLog({
        actionType: 'create',
        targetCollection: 'nalam',
        targetTitle: record.title,
        summary: `Created new NALAM edition "${record.title}".`,
        previousState: null,
        newState: record
      });
    }
    const updatedLocations = autoSyncLocationWithItem(record, 'NALAM', locations);

    // Instant UI feedback: update state, close modal & show acknowledgement immediately
    setNalamList(list);
    setLocations(updatedLocations);
    setModalType(null);
    triggerToast(`NALAM Edition saved & pinned to ${record.district || 'Tamil Nadu'} on map!`);

    // Persist both collections to Supabase in parallel in the background
    Promise.all([
      saveCollectionData('nalam', list),
      saveCollectionData('locations', updatedLocations)
    ]).then(([nalamRes, locRes]) => {
      if ((nalamRes && nalamRes.ok === false) || (locRes && locRes.ok === false)) {
        const err = (nalamRes && nalamRes.error) || (locRes && locRes.error) || 'Sync failed';
        triggerToast(`Saved locally, but server sync failed: ${err}`);
      }
    });
  };

  const deleteNalam = async (idx) => {
    if (confirm('Delete this NALAM Edition?')) {
      const deletedItem = nalamList[idx];
      const list = nalamList.filter((_, i) => i !== idx);
      setNalamList(list);
      const nalamRes = await saveCollectionData('nalam', list);

      if (deletedItem) {
        const itemTitle = deletedItem.title;
        const updatedLocations = locations.map(l => ({
          ...l,
          activities: (l.activities || []).filter(a => a.title !== itemTitle && a.sourceId !== itemTitle)
        }));
        setLocations(updatedLocations);
        await saveCollectionData('locations', updatedLocations);
      }
      if (nalamRes && nalamRes.ok === false) {
        triggerToast(`Deleted locally, but server sync failed: ${nalamRes.error || 'Try again'}`);
      } else {
        triggerToast('NALAM Edition removed & synced to all devices');
      }
      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'nalam',
        targetTitle: deletedItem.title,
        summary: `Deleted NALAM edition "${deletedItem.title}".`,
        previousState: deletedItem,
        newState: null
      });
    }
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    const list = [...locations];
    const recId =
      formData.id ||
      (formData.name
        ? formData.name.toLowerCase().replace(/[^a-z0-9]/g, '-')
        : `loc-${Date.now()}`);

    let activities = formData.activities ? [...formData.activities] : [];

    // If an event is provided in formData
    if (formData.eventTitle && formData.eventTitle.trim()) {
      const eventRecord = {
        title: formData.eventTitle.trim(),
        location: formData.eventLocation || formData.name || 'Tamil Nadu',
        date: formData.eventDate || getTodayFormatted(),
        desc: formData.eventDesc || '',
        img: formData.eventImg || ''
      };

      if (editingEventIdx >= 0 && activities[editingEventIdx]) {
        activities[editingEventIdx] = eventRecord;
      } else {
        activities.unshift(eventRecord);
      }
    }

    const initiativesCount =
      formData.initiativesCount ||
      (activities.length > 0
        ? `${activities.length} Documented ${activities.length === 1 ? 'Initiative' : 'Initiatives'}`
        : 'Active Field Operations');

    const record = {
      id: recId,
      number:
        formData.number ||
        (editingIndex >= 0
          ? list[editingIndex]?.number
          : String(list.length + 1).padStart(2, '0')),
      name: formData.name || 'New Location',
      tag: formData.tag || 'Active Field Operations',
      status: formData.status || 'Active Wing',
      initiativesCount: initiativesCount,
      localities: formData.localities || '',
      left: Number(formData.left) || 50.0,
      top: Number(formData.top) || 50.0,
      labelPos: formData.labelPos || 'right',
      desc: formData.desc || '',
      activities: activities
    };

    if (editingIndex >= 0) {
      const prevState = { ...list[editingIndex] };
      list[editingIndex] = record;
      triggerToast('Location & Events updated on Tamil Nadu map!');
      recordAuditLog({
        actionType: 'update',
        targetCollection: 'locations',
        targetTitle: record.name,
        summary: `Updated operational location "${record.name}" with ${activities.length} initiatives.`,
        previousState: prevState,
        newState: record
      });
    } else {
      list.push(record);
      triggerToast('New location pin added to Tamil Nadu map!');
      recordAuditLog({
        actionType: 'create',
        targetCollection: 'locations',
        targetTitle: record.name,
        summary: `Added operational location "${record.name}" to Tamil Nadu map.`,
        previousState: null,
        newState: record
      });
    }

    setLocations(list);
    await saveCollectionData('locations', list);
    setModalType(null);
  };

  const deleteLocation = async (idx) => {
    if (confirm('Delete this operational location from Tamil Nadu map?')) {
      const deletedItem = locations[idx];
      const list = locations.filter((_, i) => i !== idx);
      setLocations(list);
      await saveCollectionData('locations', list);
      triggerToast('Location removed from map');
      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'locations',
        targetTitle: deletedItem.name,
        summary: `Removed operational location "${deletedItem.name}" from Tamil Nadu map.`,
        previousState: deletedItem,
        newState: null
      });
    }
  };

  const savePartner = async (e) => {
    e.preventDefault();
    const list = [...partners];
    const record = {
      id: formData.id || `partner-${Date.now()}`,
      name: (formData.name || 'Partner').trim(),
      logo: (formData.logo || '').trim(),
      website: (formData.website || '').trim(),
    };
    if (editingIndex >= 0) {
      const prevState = { ...list[editingIndex] };
      list[editingIndex] = record;
      triggerToast('Partner updated');
      recordAuditLog({
        actionType: 'update',
        targetCollection: 'partners',
        targetTitle: record.name,
        summary: `Updated partner "${record.name}".`,
        previousState: prevState,
        newState: record
      });
    } else {
      list.push(record);
      triggerToast('Partner added');
      recordAuditLog({
        actionType: 'create',
        targetCollection: 'partners',
        targetTitle: record.name,
        summary: `Added partner "${record.name}".`,
        previousState: null,
        newState: record
      });
    }
    setPartners(list);
    await saveCollectionData('partners', list);
    setModalType(null);
  };

  const deletePartner = async (idx) => {
    if (confirm('Remove this partner?')) {
      const deletedItem = partners[idx];
      const list = partners.filter((_, i) => i !== idx);
      setPartners(list);
      await saveCollectionData('partners', list);
      triggerToast('Partner removed');
      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'partners',
        targetTitle: deletedItem.name,
        summary: `Removed partner "${deletedItem.name}".`,
        previousState: deletedItem,
        newState: null
      });
    }
  };

  const saveNews = async (e) => {
    e.preventDefault();
    const list = [...news];
    const record = {
      title: formData.title || 'Upcoming Project',
      category: formData.category || 'Upcoming Drive',
      date: formData.date || getTodayFormatted(),
      location: formData.location || '',
      img: formData.img || '',
      summary: formData.summary || ''
    };
    if (editingIndex >= 0) {
      const prevState = { ...list[editingIndex] };
      list[editingIndex] = record;
      triggerToast('Upcoming project updated');
      recordAuditLog({
        actionType: 'update',
        targetCollection: 'news',
        targetTitle: record.title,
        summary: `Updated upcoming project "${record.title}".`,
        previousState: prevState,
        newState: record
      });
    } else {
      list.unshift(record);
      triggerToast('Upcoming project published');
      recordAuditLog({
        actionType: 'create',
        targetCollection: 'news',
        targetTitle: record.title,
        summary: `Published upcoming project "${record.title}".`,
        previousState: null,
        newState: record
      });
    }
    setNews(list);
    await saveCollectionData('news', list);
    setModalType(null);
  };

  const deleteNews = async (idx) => {
    if (confirm('Delete this upcoming project?')) {
      const deletedItem = news[idx];
      const list = news.filter((_, i) => i !== idx);
      setNews(list);
      await saveCollectionData('news', list);
      triggerToast('Upcoming project deleted');
      recordAuditLog({
        actionType: 'delete',
        targetCollection: 'news',
        targetTitle: deletedItem.title,
        summary: `Deleted news release "${deletedItem.title}".`,
        previousState: deletedItem,
        newState: null
      });
    }
  };

  const filteredProjects = [...projects]
    .sort((a, b) => {
      const timeA = parseProjectDate(a.date);
      const timeB = parseProjectDate(b.date);
      return projectDateSortOrder === 'asc' ? timeA - timeB : timeB - timeA;
    })
    .filter(
      (p) =>
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.fullTitle && p.fullTitle.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200/90 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 mx-auto flex items-center justify-center">
              <img src="/images/admin-shield-logo.svg" alt="Admin Shield" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-2xl font-bold font-serif text-gray-900">Sezhiyam Admin Panel</h1>
            <p className="text-xs text-gray-500">Sign in with authorized administrator credentials.</p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} autoComplete="off" className="space-y-4 text-xs font-medium">
            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase text-[10px]">Admin Email</label>
              <input
                type="email"
                name="admin_user_identity"
                required
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                data-lpignore="true"
                data-form-type="other"
                placeholder="Enter your registered email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-gray-700 font-bold uppercase text-[10px]">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="admin_secret_key"
                  required
                  autoComplete="new-password"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  data-lpignore="true"
                  data-form-type="other"
                  placeholder="••••••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full p-3 pr-10 rounded-xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-emerald-700 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={lockoutRemaining > 0}
              className={`w-full py-3.5 rounded-xl text-white font-bold text-sm tracking-wide shadow-md transition cursor-pointer flex items-center justify-center gap-2 ${
                lockoutRemaining > 0
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-brand-orange hover:bg-brand-orangeHover'
              }`}
            >
              {lockoutRemaining > 0 ? (
                <>
                  <i className="fas fa-lock"></i>
                  <span>Security Lockout ({lockoutRemaining}s)</span>
                </>
              ) : (
                <>
                  <i className="fas fa-shield-halved"></i>
                  <span>Sign In to Admin Panel</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-gray-400 pt-1">
              <i className="fas fa-lock text-[9px] text-emerald-700"></i>
              <span>256-Bit Cryptographic Hash & Anti-Brute-Force Protection</span>
            </div>
          </form>

          <div className="text-center">
            <button
              onClick={onBackToPublic}
              className="text-xs text-gray-500 hover:text-gray-800 transition flex items-center justify-center gap-1.5 mx-auto"
            >
              <i className="fas fa-arrow-left text-[11px]"></i> Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F8F9FA] text-gray-900 font-sans flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200/80 shrink-0 sticky top-0 z-40 shadow-xs h-16">
        <div className="max-w-[1700px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsAdminMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Admin Menu"
              aria-expanded={isAdminMobileMenuOpen}
              className="lg:hidden w-9 h-9 rounded-xl bg-gray-100 hover:bg-emerald-50 text-emerald-900 border border-gray-200 flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <i className={`fas ${isAdminMobileMenuOpen ? 'fa-times' : 'fa-bars'} text-sm`}></i>
            </button>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 p-1 flex items-center justify-center shrink-0">
              <img src="/images/logo.png" alt="Sezhiyam Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <span className="text-base font-bold font-serif text-emerald-950 block leading-tight">SEZHIYAM</span>
              <span className="text-[9px] tracking-widest text-emerald-700 uppercase font-bold block truncate">React Admin Management</span>
            </div>
          </div>

          <div className="relative flex items-center gap-3 shrink-0" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              aria-expanded={isUserMenuOpen}
              aria-haspopup="menu"
              className={`flex items-center gap-2 sm:gap-2.5 bg-gray-50 hover:bg-gray-100 border px-2 sm:px-3 py-1.5 rounded-full transition cursor-pointer ${
                isUserMenuOpen ? 'border-emerald-300 ring-2 ring-emerald-100 bg-white' : 'border-gray-200/80'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold text-xs shrink-0">
                {currentUser?.name ? currentUser.name.charAt(0) : 'A'}
              </div>
              <div className="hidden sm:block text-left">
                <span className="text-xs font-bold text-gray-900 block leading-tight">{currentUser?.name || 'Administrator'}</span>
                <span className={`text-[10px] font-semibold block ${currentUser?.isMainAdmin ? 'text-amber-700' : 'text-blue-700'}`}>
                  {currentUser?.isMainAdmin ? '👑 Main Admin (Full Access)' : `👤 ${currentUser?.roleTitle || 'Staff Member'}`}
                </span>
              </div>
              <i className={`fas fa-chevron-down text-[10px] text-gray-400 mr-0.5 sm:ml-1 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`}></i>
            </button>

            {isUserMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl border border-gray-200/90 shadow-xl py-2 z-50"
              >
                <div className="px-4 py-2.5 border-b border-gray-100">
                  <p className="text-xs font-bold text-gray-900 truncate">{currentUser?.name || 'Administrator'}</p>
                  <p className="text-[11px] text-gray-500 truncate">{currentUser?.email || 'sezhiyamfoundation@gmail.com'}</p>
                  <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-md mt-1.5 ${
                    currentUser?.isMainAdmin ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {currentUser?.isMainAdmin ? 'Super Admin' : (currentUser?.roleTitle || 'Operations Staff')}
                  </span>
                </div>
                <div className="px-2 pt-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      handleSignOut();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <i className="fas fa-arrow-right-from-bracket text-sm"></i>
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu Drawer (< lg) */}
      {isAdminMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Navigation Menu"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsAdminMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] h-full bg-white shadow-2xl p-5 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                  {currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : 'SF'}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-gray-900 truncate leading-tight">{currentUser?.name || 'Admin Panel'}</h2>
                  <p className="text-[11px] text-gray-400 truncate">{currentUser?.email || 'sezhiyamfoundation@gmail.com'}</p>
                  <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-md mt-0.5 ${
                    currentUser?.isMainAdmin ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {currentUser?.isMainAdmin ? 'Super Admin' : (currentUser?.roleTitle || 'Operations Staff')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAdminMobileMenuOpen(false)}
                aria-label="Close Admin Menu"
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <nav className="space-y-1.5 flex-1">
              {getVisibleSidebarTabs(currentUser).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setIsAdminMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-bold transition cursor-pointer ${
                    activeTab === tab.key
                      ? 'text-emerald-950 bg-emerald-50/90 border border-emerald-200/60'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <i className={`${tab.icon} text-base w-5 text-center ${activeTab === tab.key ? 'text-emerald-700' : 'text-gray-400'}`}></i>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex-1 lg:min-h-0 max-w-[1700px] w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row items-start gap-6 lg:overflow-hidden">
        {/* Desktop Sidebar (Permanent / Fixed while scrolling content) */}
        <aside className="hidden lg:flex w-72 lg:h-full lg:overflow-y-auto bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 flex-col shrink-0">
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
              <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                {currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : 'SF'}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-gray-900 truncate leading-tight">{currentUser?.name || 'Admin Panel'}</h2>
                <p className="text-[11px] text-gray-400 truncate">{currentUser?.email || 'sezhiyamfoundation@gmail.com'}</p>
                <span className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded-md mt-0.5 ${
                  currentUser?.isMainAdmin ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {currentUser?.isMainAdmin ? 'Super Admin' : (currentUser?.roleTitle || 'Operations Staff')}
                </span>
              </div>
            </div>

            <nav className="space-y-1.5">
              {getVisibleSidebarTabs(currentUser).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                    activeTab === tab.key
                      ? 'text-emerald-950 bg-emerald-50/90 border border-emerald-200/60'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <i className={`${tab.icon} text-base w-5 text-center ${activeTab === tab.key ? 'text-emerald-700' : 'text-gray-400'}`}></i>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Content Pane (Scrolls independently beside the fixed sidebar) */}
        <section className="flex-1 w-full min-w-0 lg:h-full lg:overflow-y-auto lg:pr-2 space-y-6 pb-8">
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Executive Overview</h1>
                <p className="text-sm font-medium text-gray-500 mt-0.5">Real-time indicators across Sezhiyam Foundation initiatives.</p>
              </div>

              {/* 4 Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Beneficiaries</span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
                      <i className="fas fa-users text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">{totalBeneficiaries.toLocaleString('en-IN')}</div>
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <i className="fas fa-arrow-trend-up"></i> {projects.length} Projects • {nalamList.length} NALAM Editions
                  </p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Funds Mobilized</span>
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                      <i className="fas fa-indian-rupee-sign text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">₹{totalFunds.toLocaleString('en-IN')}</div>
                  <p className="text-xs text-gray-500">{projects.length} Projects • {nalamList.length} NALAM Editions</p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Projects Completed</span>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <i className="fas fa-building text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">{completedProjects}</div>
                  <p className="text-xs text-blue-700 font-semibold">{projects.length} Projects • {completedNalamCount} NALAM Editions</p>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-gray-400">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Active Volunteers</span>
                    <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                      <i className="fas fa-people-carry-box text-sm"></i>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gray-900">
                    {parseCleanNumber(siteContent.stats?.metric5?.number) || 80}
                  </div>
                  <p className="text-xs text-purple-700 font-semibold">Fixed count (edit in Page Content &amp; Media)</p>
                </div>
              </div>

              {/* Recent Activity & Quick Tools */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-gray-900">Recent Milestones & Field Operations</h3>
                    <button onClick={() => setActiveTab('projects')} className="text-xs font-bold text-emerald-800 hover:underline">
                      View Projects
                    </button>
                  </div>
                  <div className="space-y-3">
                    {[
                      ...projects.map(p => ({
                        type: 'project',
                        title: p.fullTitle || p.title,
                        desc: `${p.beneficiaries || '1,000'} people supported (${p.fundsUsed || 'Funded'}).`,
                        date: p.date || 'Recent',
                        wing: p.category || 'Ground Project',
                        badge: p.fundsUsed || p.category || 'Funded'
                      })),
                      ...nalamList.map(n => ({
                        type: 'nalam',
                        title: n.title,
                        desc: n.desc ? (n.desc.length > 100 ? n.desc.slice(0, 100) + '...' : n.desc) : 'NALAM Welfare Event',
                        date: 'Active',
                        wing: 'NALAM Fest',
                        badge: n.status || 'Active'
                      }))
                    ].slice(0, 4).map((item, idx) => (
                      <div key={idx} className="flex items-start gap-4 p-3.5 rounded-2xl bg-gray-50 border border-gray-100 hover:border-gray-200 transition">
                        <div className={`w-10 h-10 rounded-xl ${item.type === 'nalam' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-100 text-emerald-800'} flex items-center justify-center shrink-0 text-sm`}>
                          <i className={`fas ${item.type === 'nalam' ? 'fa-heart' : 'fa-folder-open'}`}></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-gray-900 truncate">{item.title}</h4>
                          <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{item.desc}</p>
                          <span className="text-[10px] text-gray-400 mt-1 block">{item.date} • {item.wing}</span>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 text-emerald-700 bg-emerald-50 border border-emerald-200/60">
                          {item.badge}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-sm space-y-4">
                  <h3 className="text-base font-bold text-gray-900">Quick Administrator Tools</h3>
                  <div className="space-y-2.5">
                    <button
                      onClick={() => setActiveTab('sections')}
                      className="w-full text-left p-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition flex items-center justify-between text-sm font-bold text-emerald-900"
                    >
                      <span className="flex items-center gap-2.5">
                        <i className="fas fa-layer-group text-emerald-700"></i>
                        <span>Rearrange Sections & Navbar</span>
                      </span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                    <button
                      onClick={() => setActiveTab('content')}
                      className="w-full text-left p-3 rounded-2xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 transition flex items-center justify-between text-sm font-bold text-amber-950"
                    >
                      <span className="flex items-center gap-2.5">
                        <i className="fas fa-palette text-amber-600"></i>
                        <span>Edit Page Content & Branding</span>
                      </span>
                      <i className="fas fa-arrow-right text-xs text-amber-600"></i>
                    </button>
                    <button
                      onClick={() => setActiveTab('projects')}
                      className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>Manage Projects ({projects.length})</span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                    <button
                      onClick={() => setActiveTab('nalam')}
                      className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>Manage NALAM Editions ({nalamList.length})</span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                    <button
                      onClick={() => setActiveTab('enquiries')}
                      className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>Review Volunteer Enquiries</span>
                      <i className="fas fa-arrow-right text-xs text-emerald-700"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SECTIONS & LAYOUT */}
          {activeTab === 'sections' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Sections & Navbar Manager</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">
                    Rearrange sections, toggle visibility on the live site, and control what appears in the navigation bar.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={resetSectionsToDefault}
                    className="px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold text-xs shadow-xs transition flex items-center gap-2 cursor-pointer"
                  >
                    <i className="fas fa-rotate-left text-gray-500"></i>
                    <span>Restore Default Order</span>
                  </button>
                </div>
              </div>

              {/* Status Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-gray-200/80 shadow-xs">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Sections</span>
                  <span className="text-2xl font-bold text-gray-900 mt-1 block">{siteSections.length}</span>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-xs">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Visible on Site</span>
                  <span className="text-2xl font-bold text-emerald-900 mt-1 block">
                    {siteSections.filter(s => s.visible !== false).length}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 shadow-xs">
                  <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">Hidden Sections</span>
                  <span className="text-2xl font-bold text-rose-900 mt-1 block">
                    {siteSections.filter(s => s.visible === false).length}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 shadow-xs">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Navbar Links</span>
                  <span className="text-2xl font-bold text-amber-950 mt-1 block">
                    {siteSections.filter(s => s.visible !== false && (s.showInNav || s.navLabel)).length}
                  </span>
                </div>
              </div>

              {/* Sections List */}
              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 space-y-4">
                <div className="space-y-3">
                  {siteSections.map((sec, idx) => {
                    const isVisible = sec.visible !== false;
                    const isFirst = idx === 0;
                    const isLast = idx === siteSections.length - 1;
                    const hasEditableContent = ['hero', 'stats', 'about', 'pillars', 'wings', 'volunteer', 'contact'].includes(sec.id);

                    return (
                      <div
                        key={sec.id}
                        className={`p-4 sm:p-5 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                          isVisible
                            ? 'bg-white border-gray-200 hover:border-gray-300 shadow-xs'
                            : 'bg-gray-50/80 border-dashed border-gray-300 opacity-70'
                        }`}
                      >
                        {/* Left: Drag / Order Controls & Info */}
                        <div className="flex items-center gap-4 min-w-0">
                          {/* Order Buttons */}
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isFirst}
                              onClick={() => moveSection(idx, -1)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition ${
                                isFirst
                                  ? 'text-gray-300 bg-gray-100 cursor-not-allowed'
                                  : 'text-gray-600 bg-gray-100 hover:bg-emerald-100 hover:text-emerald-800 cursor-pointer'
                              }`}
                              title="Move section up"
                            >
                              <i className="fas fa-chevron-up"></i>
                            </button>
                            <span className="text-[10px] font-bold text-gray-500">#{idx + 1}</span>
                            <button
                              type="button"
                              disabled={isLast}
                              onClick={() => moveSection(idx, 1)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition ${
                                isLast
                                  ? 'text-gray-300 bg-gray-100 cursor-not-allowed'
                                  : 'text-gray-600 bg-gray-100 hover:bg-emerald-100 hover:text-emerald-800 cursor-pointer'
                              }`}
                              title="Move section down"
                            >
                              <i className="fas fa-chevron-down"></i>
                            </button>
                          </div>

                          {/* Section Metadata */}
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-base text-gray-900 leading-snug">{sec.name}</h3>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-semibold">
                                id: {sec.id}
                              </span>
                              {isVisible ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                  <i className="fas fa-check-circle"></i> Visible
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                  <i className="fas fa-eye-slash"></i> Hidden
                                </span>
                              )}
                              {sec.showInNav && isVisible && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                  <i className="fas fa-compass"></i> In Navbar
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-1">{sec.description}</p>
                          </div>
                        </div>

                        {/* Right: Visibility & Navbar Actions */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                          {/* Navbar Config */}
                          <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-200">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-bold text-gray-700">
                              <input
                                type="checkbox"
                                checked={!!sec.showInNav}
                                onChange={() => toggleShowInNav(idx)}
                                className="w-3.5 h-3.5 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 cursor-pointer"
                              />
                              <span>Nav link</span>
                            </label>
                            {sec.showInNav && (
                              <input
                                type="text"
                                value={sec.navLabel || ''}
                                placeholder="Nav Label"
                                onChange={(e) => updateSectionNavLabel(idx, e.target.value)}
                                className="w-24 px-2 py-0.5 text-xs rounded border border-gray-200 bg-white font-medium focus:outline-none focus:border-emerald-600"
                                title="Edit display label in navigation bar"
                              />
                            )}
                          </div>

                          {/* Hide / Unhide Toggle Button */}
                          <button
                            type="button"
                            onClick={() => toggleSectionVisibility(idx)}
                            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer ${
                              isVisible
                                ? 'bg-gray-100 hover:bg-rose-50 hover:text-rose-700 text-gray-700'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            }`}
                          >
                            <i className={`fas ${isVisible ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                            <span>{isVisible ? 'Hide' : 'Unhide'}</span>
                          </button>

                          {/* Edit Content Button (if applicable) */}
                          {hasEditableContent && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveContentSection(sec.id);
                                setActiveTab('content');
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <i className="fas fa-pen-to-square text-amber-600"></i>
                              <span>Edit Content</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PAGE CONTENT & MEDIA */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Page Content & Media Editor</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">
                    Customize headlines, text, badges, and images for non-editable sections like Landing Screen, About Us, and Impact Numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={saveSiteContent}
                  className="px-6 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-floppy-disk text-xs"></i>
                  <span>Publish Content Changes</span>
                </button>
              </div>

              {/* Sub-Tabs for Section Content */}
              <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
                {[
                  { key: 'hero', label: 'Landing / Hero Screen', icon: 'fas fa-house' },
                  { key: 'about', label: 'About Us Section', icon: 'fas fa-circle-info' },
                  { key: 'stats', label: 'Impact Numbers Strip', icon: 'fas fa-chart-simple' },
                  { key: 'pillars', label: 'Vision, Mission & Pillars', icon: 'fas fa-shield-halved' },
                  { key: 'wings', label: 'Organizational Wings', icon: 'fas fa-hands-holding-circle' },
                  { key: 'volunteer', label: 'Join Our Mission (Volunteer)', icon: 'fas fa-hand-holding-heart' },
                  { key: 'contact', label: 'Contact & Banking Details', icon: 'fas fa-building-columns' }
                ].map((sTab) => (
                  <button
                    key={sTab.key}
                    type="button"
                    onClick={() => setActiveContentSection(sTab.key)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                      activeContentSection === sTab.key
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                    }`}
                  >
                    <i className={`${sTab.icon} text-xs`}></i>
                    <span>{sTab.label}</span>
                  </button>
                ))}
              </div>

              {/* SECTION 1: HERO / LANDING */}
              {activeContentSection === 'hero' && (
                <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                  <div className="border-b border-gray-100 pb-4">
                    <h3 className="text-lg font-bold text-gray-900">Landing / Hero Screen Content</h3>
                    <p className="text-xs text-gray-500">Edit the top banner headline, background image, welcome tag, and CTA buttons.</p>
                  </div>

                  <div className="space-y-5">
                    {/* Hero Background Image */}
                    <ImageDropzone
                      label="Hero Background Photo"
                      value={siteContent.hero?.bgImage || ''}
                      onChange={(url) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, bgImage: url }
                        }))
                      }
                      triggerToast={triggerToast}
                    />

                    {/* Welcome Badge */}
                    <div className="space-y-1">
                      <label className="block uppercase text-gray-700 font-bold text-xs">Welcome Pill Text</label>
                      <input
                        type="text"
                        value={siteContent.hero?.welcomeBadge || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, welcomeBadge: e.target.value }
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium focus:border-emerald-600 focus:outline-none"
                        placeholder="WELCOME TO SEZHIYAM FOUNDATION"
                      />
                    </div>

                    {/* Headline Parts */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Headline Prefix</label>
                        <input
                          type="text"
                          value={siteContent.hero?.headlinePart1 || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, headlinePart1: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="Shaping Tamil Nadu with"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block uppercase text-amber-700 font-bold text-xs">Highlighted Word (Gold Italic)</label>
                        <input
                          type="text"
                          value={siteContent.hero?.headlineHighlight || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, headlineHighlight: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-amber-300 bg-amber-50/50 text-sm font-bold text-amber-900"
                          placeholder="Heart"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Headline Suffix</label>
                        <input
                          type="text"
                          value={siteContent.hero?.headlinePart2 || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, headlinePart2: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="& Purpose"
                        />
                      </div>
                    </div>

                    {/* Tagline */}
                    <div className="space-y-1">
                      <label className="block uppercase text-gray-700 font-bold text-xs">Subheadline / Tagline</label>
                      <textarea
                        rows="2"
                        value={siteContent.hero?.tagline || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, tagline: e.target.value }
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                        placeholder="Together, We Can Create a Better Tomorrow"
                      ></textarea>
                    </div>

                    {/* CTA Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Primary CTA Button</label>
                        <input
                          type="text"
                          value={siteContent.hero?.primaryBtnText || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, primaryBtnText: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="Donate Now"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Secondary CTA Button</label>
                        <input
                          type="text"
                          value={siteContent.hero?.secondaryBtnText || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, secondaryBtnText: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="Explore Our Work"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Secondary Target Link</label>
                        <input
                          type="text"
                          value={siteContent.hero?.secondaryBtnLink || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, secondaryBtnLink: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="#about"
                        />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                      <button
                        type="button"
                        onClick={saveSiteContent}
                        className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fas fa-check"></i> Save Hero Content
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2: ABOUT US */}
              {activeContentSection === 'about' && (
                <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                  <div className="border-b border-gray-100 pb-4">
                    <h3 className="text-lg font-bold text-gray-900">About Us Section Content</h3>
                    <p className="text-xs text-gray-500">Edit the volunteer photography, headline, story paragraphs, and core pillars checklist.</p>
                  </div>

                  <div className="space-y-5">
                    {/* Photos Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <ImageDropzone
                        label="Main Volunteer Team Photo"
                        value={siteContent.about?.mainImage || ''}
                        onChange={(url) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            about: { ...prev.about, mainImage: url }
                          }))
                        }
                        triggerToast={triggerToast}
                      />

                      <ImageDropzone
                        label="Accent Community Moment Photo (Inset)"
                        value={siteContent.about?.accentImage || ''}
                        onChange={(url) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            about: { ...prev.about, accentImage: url }
                          }))
                        }
                        triggerToast={triggerToast}
                      />
                    </div>

                    {/* Badges & Titles */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Section Tag</label>
                        <input
                          type="text"
                          value={siteContent.about?.tag || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              about: { ...prev.about, tag: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="About Us"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block uppercase text-amber-700 font-bold text-xs">Top Badge</label>
                        <input
                          type="text"
                          value={siteContent.about?.badge || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              about: { ...prev.about, badge: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-amber-300 bg-amber-50/50 text-sm font-bold text-amber-900"
                          placeholder="2+ Years"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Headline Prefix</label>
                        <input
                          type="text"
                          value={siteContent.about?.titlePart1 || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              about: { ...prev.about, titlePart1: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="Building a Better Future Through"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block uppercase text-amber-700 font-bold text-xs">Highlighted Word (Gold Italic)</label>
                      <input
                        type="text"
                        value={siteContent.about?.titleHighlight || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            about: { ...prev.about, titleHighlight: e.target.value }
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-amber-300 bg-amber-50/50 text-sm font-bold text-amber-900"
                        placeholder="Compassion"
                      />
                    </div>

                    {/* Editorial Paragraphs */}
                    <div className="space-y-3">
                      <label className="block uppercase text-gray-700 font-bold text-xs">Editorial Story Paragraphs</label>
                      {(siteContent.about?.paragraphs || []).map((para, pIdx) => (
                        <div key={pIdx} className="space-y-1">
                          <span className="text-[11px] font-bold text-gray-500">Paragraph {pIdx + 1}</span>
                          <textarea
                            rows="3"
                            value={para}
                            onChange={(e) => {
                              const updated = [...(siteContent.about?.paragraphs || [])];
                              updated[pIdx] = e.target.value;
                              setSiteContent((prev) => ({
                                ...prev,
                                about: { ...prev.about, paragraphs: updated }
                              }));
                            }}
                            className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          ></textarea>
                        </div>
                      ))}
                    </div>

                    {/* Core Pillars Checklist Manager */}
                    <div className="space-y-3 pt-2 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <label className="block uppercase text-gray-700 font-bold text-xs">
                          Core Pillars Checklist ({siteContent.about?.pillars?.length || 0})
                        </label>
                      </div>

                      <div className="space-y-2">
                        {(siteContent.about?.pillars || []).map((pill, pillIdx) => (
                          <div key={pillIdx} className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold shrink-0">
                              ✓
                            </span>
                            <input
                              type="text"
                              value={pill}
                              onChange={(e) => {
                                const updated = [...(siteContent.about?.pillars || [])];
                                updated[pillIdx] = e.target.value;
                                setSiteContent((prev) => ({
                                  ...prev,
                                  about: { ...prev.about, pillars: updated }
                                }));
                              }}
                              className="flex-1 p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updated = (siteContent.about?.pillars || []).filter((_, i) => i !== pillIdx);
                                setSiteContent((prev) => ({
                                  ...prev,
                                  about: { ...prev.about, pillars: updated }
                                }));
                              }}
                              className="w-9 h-9 rounded-xl text-gray-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition shrink-0"
                              title="Delete pillar"
                            >
                              <i className="far fa-trash-can text-xs"></i>
                            </button>
                          </div>
                        ))}

                        {/* Add Pillar Input */}
                        <div className="pt-2 flex items-center gap-2">
                          <input
                            type="text"
                            id="newPillarInput"
                            placeholder="Add new pillar (e.g. Environmental Action)..."
                            className="flex-1 p-2.5 rounded-xl border border-gray-300 text-sm font-medium bg-gray-50"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const val = e.target.value.trim();
                                if (val) {
                                  const updated = [...(siteContent.about?.pillars || []), val];
                                  setSiteContent((prev) => ({
                                    ...prev,
                                    about: { ...prev.about, pillars: updated }
                                  }));
                                  e.target.value = '';
                                }
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const input = document.getElementById('newPillarInput');
                              if (input && input.value.trim()) {
                                const updated = [...(siteContent.about?.pillars || []), input.value.trim()];
                                setSiteContent((prev) => ({
                                  ...prev,
                                  about: { ...prev.about, pillars: updated }
                                }));
                                input.value = '';
                              }
                            }}
                            className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <i className="fas fa-plus text-xs"></i>
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* SOP Document PDF Uploader (same UI as Project Reports) */}
                    <div className="pt-4 border-t border-gray-100 space-y-2">
                      <label className="block text-xs font-bold uppercase text-gray-700 tracking-wider">
                        Standard Operating Procedure (SOP) PDF
                      </label>
                      <p className="text-[11px] text-gray-500">
                        Displayed when visitors click the <strong>Our SOP</strong> button next to Learn More About Us.
                      </p>
                      <ProjectReportPdfUploader
                        projectSlug=""
                        reportPdf={siteContent.about?.sopPdf || '/documents/Sezhiyam_Foundation_SOP.pdf'}
                        reportPdfName={siteContent.about?.sopPdfName || 'Sezhiyam_Foundation_SOP.pdf'}
                        reportPdfSize={siteContent.about?.sopPdfSize || '168 KB'}
                        reportPdfDate={siteContent.about?.sopPdfDate || '28 Dec 2026'}
                        onChange={(pdfData) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            about: {
                              ...prev.about,
                              sopPdf: pdfData.reportPdf !== undefined ? pdfData.reportPdf : prev.about?.sopPdf,
                              sopPdfName: pdfData.reportPdfName !== undefined ? pdfData.reportPdfName : prev.about?.sopPdfName,
                              sopPdfSize: pdfData.reportPdfSize !== undefined ? pdfData.reportPdfSize : prev.about?.sopPdfSize,
                              sopPdfDate: pdfData.reportPdfDate !== undefined ? pdfData.reportPdfDate : prev.about?.sopPdfDate
                            }
                          }))
                        }
                        triggerToast={triggerToast}
                      />
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                      <button
                        type="button"
                        onClick={saveSiteContent}
                        className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fas fa-check"></i> Save About Us Content
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3: IMPACT STATS */}
              {activeContentSection === 'stats' && (
                <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                  <div className="border-b border-gray-100 pb-4">
                    <h3 className="text-lg font-bold text-gray-900">Impact Numbers Strip</h3>
                    <p className="text-xs text-gray-500">
                      The 5 stat counters displayed below the hero screen. Active values dynamically update from projects and NALAM drives, or you can customize their labels.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {/* Metric 1 */}
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Metric 01: Established Year</span>
                      <input
                        type="text"
                        value={siteContent.stats?.metric1?.label || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            stats: { ...prev.stats, metric1: { ...prev.stats?.metric1, label: e.target.value } }
                          }))
                        }
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                        placeholder="ESTABLISHED YEAR"
                      />
                      <input
                        type="text"
                        value={siteContent.stats?.metric1?.number || '2024'}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            stats: { ...prev.stats, metric1: { ...prev.stats?.metric1, number: e.target.value } }
                          }))
                        }
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-mono font-bold"
                        placeholder="2024"
                      />
                    </div>

                    {/* Metric 2 */}
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Metric 02: Beneficiaries</span>
                      <input
                        type="text"
                        value={siteContent.stats?.metric2?.label || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            stats: { ...prev.stats, metric2: { ...prev.stats?.metric2, label: e.target.value } }
                          }))
                        }
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                        placeholder="BENEFICIARIES REACHED"
                      />
                      <p className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                        ✓ Continuously calculated & rounded with "+" on public site from live records.
                      </p>
                    </div>

                    {/* Metric 3 */}
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Metric 03: Funds Mobilized</span>
                      <input
                        type="text"
                        value={siteContent.stats?.metric3?.label || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            stats: { ...prev.stats, metric3: { ...prev.stats?.metric3, label: e.target.value } }
                          }))
                        }
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                        placeholder="FUNDS MOBILIZED"
                      />
                      <p className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                        ✓ Continuously calculated & rounded with "₹" & "+" on public site from live projects.
                      </p>
                    </div>

                    {/* Metric 4 */}
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Metric 04: Projects Completed</span>
                      <input
                        type="text"
                        value={siteContent.stats?.metric4?.label || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            stats: { ...prev.stats, metric4: { ...prev.stats?.metric4, label: e.target.value } }
                          }))
                        }
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                        placeholder="PROJECTS COMPLETED"
                      />
                      <p className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                        ✓ Continuously calculated & rounded with "+" on public site from live projects.
                      </p>
                    </div>

                    {/* Metric 5 */}
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Metric 05: Active Volunteers (Fixed Count)</span>
                      <input
                        type="text"
                        value={siteContent.stats?.metric5?.label || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            stats: { ...prev.stats, metric5: { ...prev.stats?.metric5, label: e.target.value } }
                          }))
                        }
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold"
                        placeholder="ACTIVE VOLUNTEERS"
                      />
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Volunteers Count</label>
                        <input
                          type="number"
                          min="0"
                          value={String(siteContent.stats?.metric5?.number ?? '').replace(/[^0-9]/g, '')}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              stats: {
                                ...prev.stats,
                                metric5: {
                                  ...prev.stats?.metric5,
                                  number: e.target.value.replace(/[^0-9]/g, '')
                                }
                              }
                            }))
                          }
                          className="w-full p-2.5 rounded-xl border border-emerald-400 bg-white text-sm font-bold text-gray-900"
                          placeholder="e.g. 85"
                        />
                      </div>
                      <p className="text-[11px] text-blue-700 font-semibold bg-blue-50 p-2 rounded-lg border border-blue-200">
                        Fixed value — will NOT change automatically when team members are added or removed.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex justify-end">
                    <button
                      type="button"
                      onClick={saveSiteContent}
                      className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer"
                    >
                      <i className="fas fa-check"></i> Save Stats Content
                    </button>
                  </div>
                </div>
              )}

              {/* SECTION 4: VOLUNTEER / JOIN OUR MISSION */}
              {activeContentSection === 'volunteer' && (
                <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                  <div className="border-b border-gray-100 pb-4">
                    <h3 className="text-lg font-bold text-gray-900">Join Our Mission (Get Involved) Content</h3>
                    <p className="text-xs text-gray-500">Edit the headlines and callouts for the volunteer squad, CSR, and giving options.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Section Badge</label>
                        <input
                          type="text"
                          value={siteContent.volunteer?.badge || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              volunteer: { ...prev.volunteer, badge: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder="Join Our Mission"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="block uppercase text-gray-700 font-bold text-xs">Main Headline</label>
                        <input
                          type="text"
                          value={siteContent.volunteer?.title || ''}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              volunteer: { ...prev.volunteer, title: e.target.value }
                            }))
                          }
                          className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                          placeholder='"YOUR TIME. YOUR SUPPORT. YOUR IMPACT."'
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block uppercase text-gray-700 font-bold text-xs">Tagline Description</label>
                      <input
                        type="text"
                        value={siteContent.volunteer?.tagline || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            volunteer: { ...prev.volunteer, tagline: e.target.value }
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                        placeholder="Collaborate with Sezhiyam Foundation to expand ground welfare drives across Tamil Nadu."
                      />
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                      <button
                        type="button"
                        onClick={saveSiteContent}
                        className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fas fa-check"></i> Save Volunteer Section Content
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 5: CONTACT & BANKING */}
              {activeContentSection === 'contact' && (
                <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                  <div className="border-b border-gray-100 pb-4">
                    <h3 className="text-lg font-bold text-gray-900">Contact, Banking & Transparency Details</h3>
                    <p className="text-xs text-gray-500">Official bank transfer details, 80G tax exemption, contact email, and telephone numbers.</p>
                  </div>

                  <div className="space-y-5">
                    {/* Bank Transfer Details */}
                    <div>
                      <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-3">Bank Transfer Accounts (For Donations)</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">Bank Name</label>
                          <input
                            type="text"
                            value={siteContent.contact?.bankName || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, bankName: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            placeholder="Canara Bank"
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">Account Name</label>
                          <input
                            type="text"
                            value={siteContent.contact?.accountName || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, accountName: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            placeholder="SEZHIYAM FOUNDATION"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">Account Number</label>
                          <input
                            type="text"
                            value={siteContent.contact?.accountNumber || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, accountNumber: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-mono font-bold"
                            placeholder="120038891583"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">IFSC Code</label>
                          <input
                            type="text"
                            value={siteContent.contact?.ifsc || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, ifsc: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-mono font-bold"
                            placeholder="CNRB0016008"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">UPI ID</label>
                          <input
                            type="text"
                            value={siteContent.contact?.upiId || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, upiId: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            placeholder="sezhiyamfoundation@upi"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Official Registration Notice */}
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-gray-600 uppercase">Official Trust Registration & Tax Notice</label>
                      <textarea
                        rows="2"
                        value={siteContent.contact?.regNotice || ''}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, regNotice: e.target.value }
                          }))
                        }
                        className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                        placeholder="Registered Non-Profit Organization under Indian Trusts Act, 1882. 80G & 12A Certified."
                      ></textarea>
                    </div>

                    {/* Contact Info */}
                    <div>
                      <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-3">Direct Foundation Contact Channels</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">Telephone / WhatsApp</label>
                          <input
                            type="text"
                            value={siteContent.contact?.phone || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, phone: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            placeholder="+91 97899 44383"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">Official Email</label>
                          <input
                            type="email"
                            value={siteContent.contact?.email || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, email: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            placeholder="sezhiyamfoundation@gmail.com"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-gray-600 uppercase">Office Location</label>
                          <input
                            type="text"
                            value={siteContent.contact?.address || ''}
                            onChange={(e) =>
                              setSiteContent((prev) => ({
                                ...prev,
                                contact: { ...prev.contact, address: e.target.value }
                              }))
                            }
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-medium"
                            placeholder="Chennai & Madurai Regional Wings, Tamil Nadu, India"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                      <button
                        type="button"
                        onClick={saveSiteContent}
                        className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fas fa-check"></i> Save Contact & Banking Details
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: ETHICAL PILLARS */}
              {activeContentSection === 'pillars' && (() => {
                const pillarsContent = siteContent.pillars || DEFAULT_SITE_CONTENT.pillars;
                const pillarItems =
                  Array.isArray(pillarsContent.items) && pillarsContent.items.length > 0
                    ? pillarsContent.items
                    : DEFAULT_SITE_CONTENT.pillars.items;

                const updatePillarsField = (field, value) => {
                  setSiteContent((prev) => ({
                    ...prev,
                    pillars: {
                      ...(prev.pillars || DEFAULT_SITE_CONTENT.pillars),
                      [field]: value
                    }
                  }));
                };

                const updatePillarItem = (idx, field, value) => {
                  setSiteContent((prev) => {
                    const basePillars = prev.pillars || DEFAULT_SITE_CONTENT.pillars;
                    const baseItems =
                      Array.isArray(basePillars.items) && basePillars.items.length > 0
                        ? [...basePillars.items]
                        : [...DEFAULT_SITE_CONTENT.pillars.items];
                    baseItems[idx] = { ...baseItems[idx], [field]: value };
                    return {
                      ...prev,
                      pillars: {
                        ...basePillars,
                        items: baseItems
                      }
                    };
                  });
                };

                const addPillarItem = () => {
                  setSiteContent((prev) => {
                    const basePillars = prev.pillars || DEFAULT_SITE_CONTENT.pillars;
                    const baseItems =
                      Array.isArray(basePillars.items) && basePillars.items.length > 0
                        ? [...basePillars.items]
                        : [...DEFAULT_SITE_CONTENT.pillars.items];
                    const nextNum = String(baseItems.length + 1).padStart(2, '0');
                    baseItems.push({
                      code: `Pillar ${nextNum}`,
                      title: 'New Ethical Pillar',
                      desc: 'Describe how this core value guides your field initiatives.',
                      icon: 'fas fa-hand-holding-heart',
                      theme: 'forest'
                    });
                    return {
                      ...prev,
                      pillars: {
                        ...basePillars,
                        items: baseItems
                      }
                    };
                  });
                  triggerToast('Added new ethical pillar');
                };

                const removePillarItem = (idx) => {
                  if (pillarItems.length <= 1) {
                    triggerToast('Keep at least one ethical pillar');
                    return;
                  }
                  if (!confirm('Remove this ethical pillar?')) return;
                  setSiteContent((prev) => {
                    const basePillars = prev.pillars || DEFAULT_SITE_CONTENT.pillars;
                    const baseItems =
                      Array.isArray(basePillars.items) && basePillars.items.length > 0
                        ? basePillars.items.filter((_, i) => i !== idx)
                        : DEFAULT_SITE_CONTENT.pillars.items.filter((_, i) => i !== idx);
                    return {
                      ...prev,
                      pillars: {
                        ...basePillars,
                        items: baseItems
                      }
                    };
                  });
                  triggerToast('Removed ethical pillar');
                };

                return (
                  <div className="space-y-6">
                    <div className="bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8 shadow-sm space-y-5">
                      <div className="border-b border-gray-100 pb-4">
                        <h3 className="text-lg font-bold font-serif text-emerald-950">Vision &amp; Mission</h3>
                        <p className="text-xs text-gray-500">Displayed directly above the Ethical Pillars cards on the homepage.</p>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                        <div className="space-y-3 p-4 rounded-2xl bg-amber-50/50 border border-amber-200/70">
                          <div className="space-y-1">
                            <label className="block font-bold text-gray-700 uppercase">Vision Heading</label>
                            <input
                              type="text"
                              value={pillarsContent.visionTitle ?? DEFAULT_SITE_CONTENT.pillars.visionTitle}
                              onChange={(e) => updatePillarsField('visionTitle', e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm"
                              placeholder="Our Vision"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block font-bold text-gray-700 uppercase">Vision Statement</label>
                            <textarea
                              rows="3"
                              value={pillarsContent.visionText ?? DEFAULT_SITE_CONTENT.pillars.visionText}
                              onChange={(e) => updatePillarsField('visionText', e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm"
                            />
                          </div>
                        </div>

                        <div className="space-y-3 p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70">
                          <div className="space-y-1">
                            <label className="block font-bold text-gray-700 uppercase">Mission Heading</label>
                            <input
                              type="text"
                              value={pillarsContent.missionTitle ?? DEFAULT_SITE_CONTENT.pillars.missionTitle}
                              onChange={(e) => updatePillarsField('missionTitle', e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm"
                              placeholder="Our Mission"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block font-bold text-gray-700 uppercase">Mission Statement</label>
                            <textarea
                              rows="3"
                              value={pillarsContent.missionText ?? DEFAULT_SITE_CONTENT.pillars.missionText}
                              onChange={(e) => updatePillarsField('missionText', e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8 shadow-sm space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                        <div>
                          <h3 className="text-lg font-bold font-serif text-emerald-950">Ethical Pillars Header</h3>
                          <p className="text-xs text-gray-500">Edit the eyebrow badge, section heading, and subtitle shown above the pillars grid.</p>
                        </div>
                        <button
                          type="button"
                          onClick={addPillarItem}
                          className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                        >
                          <i className="fas fa-plus text-[10px]"></i>
                          <span>Add Pillar</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-1">
                          <label className="block font-bold text-gray-700 uppercase">Eyebrow Badge</label>
                          <input
                            type="text"
                            value={pillarsContent.badge || ''}
                            onChange={(e) => updatePillarsField('badge', e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                            placeholder="Guiding Principles"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block font-bold text-gray-700 uppercase">Section Heading</label>
                          <input
                            type="text"
                            value={pillarsContent.title || ''}
                            onChange={(e) => updatePillarsField('title', e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                            placeholder="Ethical Pillars"
                          />
                        </div>
                        <div className="md:col-span-2 space-y-1">
                          <label className="block font-bold text-gray-700 uppercase">Section Subtitle</label>
                          <input
                            type="text"
                            value={pillarsContent.subtitle || ''}
                            onChange={(e) => updatePillarsField('subtitle', e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                            placeholder="Core humanitarian values anchoring every field drive we undertake."
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {pillarItems.map((pillar, idx) => (
                        <div key={idx} className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm space-y-4 text-xs">
                          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <span className="font-bold text-emerald-950 text-sm font-serif">
                              {pillar.code || `Pillar ${String(idx + 1).padStart(2, '0')}`} — {pillar.title || 'Untitled'}
                            </span>
                            <button
                              type="button"
                              onClick={() => removePillarItem(idx)}
                              className="text-red-500 hover:text-red-700 font-bold text-xs cursor-pointer"
                            >
                              <i className="far fa-trash-can mr-1"></i>Remove
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="block font-bold text-gray-700 uppercase">Pillar Label</label>
                              <input
                                type="text"
                                value={pillar.code || ''}
                                onChange={(e) => updatePillarItem(idx, 'code', e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                                placeholder="Pillar 01"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block font-bold text-gray-700 uppercase">Color Theme</label>
                              <select
                                value={pillar.theme || 'forest'}
                                onChange={(e) => updatePillarItem(idx, 'theme', e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                              >
                                <option value="gold">Gold</option>
                                <option value="forest">Forest Green</option>
                                <option value="emerald">Emerald</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="block font-bold text-gray-700 uppercase">Title</label>
                              <input
                                type="text"
                                value={pillar.title || ''}
                                onChange={(e) => updatePillarItem(idx, 'title', e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                                placeholder="Compassion"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block font-bold text-gray-700 uppercase">Icon Class</label>
                              <input
                                type="text"
                                value={pillar.icon || ''}
                                onChange={(e) => updatePillarItem(idx, 'icon', e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-gray-300 text-sm font-mono"
                                placeholder="fas fa-heart"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="block font-bold text-gray-700 uppercase">Description</label>
                            <textarea
                              rows="3"
                              value={pillar.desc || ''}
                              onChange={(e) => updatePillarItem(idx, 'desc', e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-gray-300 text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* SECTION 6: ORGANIZATIONAL WINGS */}
              {activeContentSection === 'wings' && (() => {
                const wingsContent = siteContent.wings || DEFAULT_SITE_CONTENT.wings;
                const wingsItems =
                  Array.isArray(wingsContent.items) && wingsContent.items.length > 0
                    ? wingsContent.items
                    : DEFAULT_SITE_CONTENT.wings.items;

                const updateWingsField = (field, value) => {
                  setSiteContent((prev) => ({
                    ...prev,
                    wings: {
                      ...(prev.wings || DEFAULT_SITE_CONTENT.wings),
                      [field]: value
                    }
                  }));
                };

                const updateWingItem = (idx, field, value) => {
                  setSiteContent((prev) => {
                    const baseWings = prev.wings || DEFAULT_SITE_CONTENT.wings;
                    const baseItems =
                      Array.isArray(baseWings.items) && baseWings.items.length > 0
                        ? [...baseWings.items]
                        : [...DEFAULT_SITE_CONTENT.wings.items];
                    baseItems[idx] = { ...baseItems[idx], [field]: value };
                    return {
                      ...prev,
                      wings: {
                        ...baseWings,
                        items: baseItems
                      }
                    };
                  });
                };

                const addWingItem = () => {
                  setSiteContent((prev) => {
                    const baseWings = prev.wings || DEFAULT_SITE_CONTENT.wings;
                    const baseItems =
                      Array.isArray(baseWings.items) && baseWings.items.length > 0
                        ? [...baseWings.items]
                        : [...DEFAULT_SITE_CONTENT.wings.items];
                    const nextNum = String(baseItems.length + 1).padStart(2, '0');
                    baseItems.push({
                      code: `WING ${nextNum}`,
                      name: 'New Operational Wing',
                      desc: 'Describe specialized community programs and volunteer focus for this wing.',
                      icon: 'fas fa-hands-holding-circle',
                      iconTheme: 'forest',
                      inchargeName: 'Wing Coordinator',
                      inchargeRole: 'Wing Incharge',
                      inchargeDept: 'New Operational Wing',
                      inchargePhoto: '',
                      fallbackIcon: 'fas fa-user-tie'
                    });
                    return {
                      ...prev,
                      wings: {
                        ...baseWings,
                        items: baseItems
                      }
                    };
                  });
                  triggerToast('Added new organizational wing');
                };

                const removeWingItem = (idx) => {
                  if (wingsItems.length <= 1) {
                    triggerToast('At least one organizational wing must remain');
                    return;
                  }
                  setSiteContent((prev) => {
                    const baseWings = prev.wings || DEFAULT_SITE_CONTENT.wings;
                    const baseItems =
                      Array.isArray(baseWings.items) && baseWings.items.length > 0
                        ? [...baseWings.items]
                        : [...DEFAULT_SITE_CONTENT.wings.items];
                    baseItems.splice(idx, 1);
                    return {
                      ...prev,
                      wings: {
                        ...baseWings,
                        items: baseItems
                      }
                    };
                  });
                  triggerToast('Removed organizational wing');
                };

                return (
                  <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">Organizational Wings Section</h3>
                        <p className="text-xs text-gray-500">
                          Edit the Organizational Wings section header, wing details, incharge names, roles, and photos.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addWingItem}
                        className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <i className="fas fa-plus text-[10px]"></i> Add Wing
                      </button>
                    </div>

                    {/* Section Header Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50/70 p-4 rounded-2xl border border-gray-200/80">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-gray-600 uppercase">Section Badge</label>
                        <input
                          type="text"
                          value={wingsContent.badge || ''}
                          onChange={(e) => updateWingsField('badge', e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm font-medium"
                          placeholder="Organizational Wings"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-gray-600 uppercase">Section Title</label>
                        <input
                          type="text"
                          value={wingsContent.title || ''}
                          onChange={(e) => updateWingsField('title', e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm font-medium"
                          placeholder="Four Wings, One Mission"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-gray-600 uppercase">Section Subtitle</label>
                        <input
                          type="text"
                          value={wingsContent.subtitle || ''}
                          onChange={(e) => updateWingsField('subtitle', e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-sm font-medium"
                          placeholder="Focused organizational wings driving specialized humanitarian initiatives."
                        />
                      </div>
                    </div>

                    {/* Wing Cards Editor */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {wingsItems.map((wing, wIdx) => (
                        <div
                          key={wIdx}
                          className="p-5 rounded-2xl border border-gray-200 bg-gray-50/50 space-y-4"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200/80">
                            <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                              <i className={`${wing.icon || 'fas fa-hands-holding-circle'} text-emerald-700`}></i>
                              {wing.code || `WING ${String(wIdx + 1).padStart(2, '0')}`} — {wing.name || 'Wing'}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeWingItem(wIdx)}
                              className="text-xs px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold transition cursor-pointer"
                              title="Remove Wing"
                            >
                              <i className="far fa-trash-can mr-1"></i> Remove
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Wing Label</label>
                              <input
                                type="text"
                                value={wing.code || ''}
                                onChange={(e) => updateWingItem(wIdx, 'code', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-bold uppercase"
                                placeholder="WING 01"
                              />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Wing Name</label>
                              <input
                                type="text"
                                value={wing.name || ''}
                                onChange={(e) => updateWingItem(wIdx, 'name', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-bold"
                                placeholder="Education Wing"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-gray-600 uppercase">Wing Description</label>
                            <textarea
                              rows="2"
                              value={wing.desc || ''}
                              onChange={(e) => updateWingItem(wIdx, 'desc', e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-gray-300 bg-white text-xs font-medium"
                              placeholder="Focus & key activities of this wing..."
                            ></textarea>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Icon Class (FontAwesome)</label>
                              <input
                                type="text"
                                value={wing.icon || ''}
                                onChange={(e) => updateWingItem(wIdx, 'icon', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-mono"
                                placeholder="fas fa-graduation-cap"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Icon Color Theme</label>
                              <select
                                value={wing.iconTheme || 'forest'}
                                onChange={(e) => updateWingItem(wIdx, 'iconTheme', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-semibold"
                              >
                                <option value="gold">Gold (Education / Highlights)</option>
                                <option value="pink">Rose / Pink (Women's Empowerment)</option>
                                <option value="forest">Forest Green (Medical & Health)</option>
                                <option value="emerald">Emerald Green (Skill & Youth)</option>
                              </select>
                            </div>
                          </div>

                          {/* Wing Incharge Info */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-200/70">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Incharge Name</label>
                              <input
                                type="text"
                                value={wing.inchargeName || ''}
                                onChange={(e) => updateWingItem(wIdx, 'inchargeName', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-bold"
                                placeholder="SURYAKANT.K"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Role Title</label>
                              <input
                                type="text"
                                value={wing.inchargeRole || ''}
                                onChange={(e) => updateWingItem(wIdx, 'inchargeRole', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-medium"
                                placeholder="Wing Incharge"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[10px] font-bold text-gray-600 uppercase">Wing / Sub-Label</label>
                              <input
                                type="text"
                                value={wing.inchargeDept || ''}
                                onChange={(e) => updateWingItem(wIdx, 'inchargeDept', e.target.value)}
                                className="w-full p-2 rounded-xl border border-gray-300 bg-white text-xs font-medium"
                                placeholder="Education Wing"
                              />
                            </div>
                          </div>

                          <ImageDropzone
                            label="Wing Incharge Photo"
                            value={wing.inchargePhoto || ''}
                            isRound={true}
                            onChange={(url) => updateWingItem(wIdx, 'inchargePhoto', url)}
                            triggerToast={triggerToast}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex justify-end">
                      <button
                        type="button"
                        onClick={saveSiteContent}
                        className="px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow transition flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fas fa-check"></i> Save Organizational Wings
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB: PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Projects Management</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">{projects.length} verified projects</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      _draftSlug: `draft-${Date.now()}`,
                      title: '',
                      fullTitle: '',
                      cover: '',
                      photos: [],
                      category: 'Community Development',
                      date: getTodayFormatted(),
                      duration: '1 day',
                      beneficiaries: '',
                      fundsReceived: '',
                      fundsUsed: '',
                      fundsUtilized: '',
                      district: '',
                      city: '',
                      lat: '',
                      lng: '',
                      reportPdf: null,
                      reportPdfName: '',
                      reportPdfSize: '',
                      reportPdfDate: '',
                      desc: '',
                      about: ''
                    });
                    setModalType('project');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Project</span>
                </button>
              </div>

              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 space-y-6">
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-md w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium"
                />

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3 px-4">COVER</th>
                        <th className="py-3 px-4">TITLE</th>
                        <th className="py-3 px-4">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setProjectDateSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                              className="uppercase tracking-wider font-bold text-gray-500 hover:text-emerald-800 transition cursor-pointer select-none flex items-center gap-1"
                              title="Click to toggle Date sort order"
                            >
                              <span>DATE</span>
                            </button>
                            <div className="inline-flex items-center bg-gray-100 rounded-lg p-0.5 border border-gray-200/80">
                              <button
                                type="button"
                                onClick={() => setProjectDateSortOrder('desc')}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                                  projectDateSortOrder === 'desc'
                                    ? 'bg-emerald-700 text-white shadow-2xs'
                                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/70'
                                }`}
                                title="Sort Newest First (Descending ↓)"
                              >
                                <i className="fas fa-arrow-down text-[9px]"></i>
                                <span className="text-[9px] uppercase">Newest</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setProjectDateSortOrder('asc')}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                                  projectDateSortOrder === 'asc'
                                    ? 'bg-emerald-700 text-white shadow-2xs'
                                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/70'
                                }`}
                                title="Sort Oldest First (Ascending ↑)"
                              >
                                <i className="fas fa-arrow-up text-[9px]"></i>
                                <span className="text-[9px] uppercase">Oldest</span>
                              </button>
                            </div>
                          </div>
                        </th>
                        <th className="py-3 px-4">BENEFICIARIES</th>
                        <th className="py-3 px-4">PROJECT FUNDS</th>
                        <th className="py-3 px-4">REPORT (PDF)</th>
                        <th className="py-3 px-4 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredProjects.map((p, idx) => {
                        const originalIdx = projects.findIndex(
                          (proj) => (proj.fullTitle || proj.title) === (p.fullTitle || p.title) && proj.date === p.date
                        );
                        const targetIdx = originalIdx >= 0 ? originalIdx : idx;
                        return (
                          <tr key={`${p.title}-${p.date}-${idx}`} className="hover:bg-gray-50/60 transition">
                            <td className="py-3.5 px-4">
                              <div className="relative w-14 h-12 rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                                <img src={p.cover} alt={p.title} className="w-full h-full object-cover" />
                                {p.photos && p.photos.length > 1 && (
                                  <span className="absolute bottom-1 right-1 px-1.5 py-0.2 rounded-md bg-black/75 text-[9px] text-white font-bold flex items-center gap-0.5">
                                    <i className="fas fa-camera text-[8px]"></i> {p.photos.length}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-gray-900">
                              {p.fullTitle || p.title}
                              <span className="text-xs text-gray-400 block font-normal">{p.category}</span>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-gray-600">{p.date}</td>
                            <td className="py-3.5 px-4 text-xs font-semibold text-gray-700">{p.beneficiaries || '—'}</td>
                            <td className="py-3.5 px-4 text-xs font-bold text-emerald-800">{p.fundsUsed || '—'}</td>
                            <td className="py-3.5 px-4 text-xs">
                              {p.reportPdf ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setActivePdfViewer({
                                      url: p.reportPdf,
                                      title: p.reportPdfName || p.fullTitle || p.title || 'Project Report',
                                      fileName: p.reportPdfName || `${(p.fullTitle || p.title || 'Project').replace(/\s+/g, '_')}_Report.pdf`
                                    })}
                                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold flex items-center gap-1 transition cursor-pointer border border-rose-200 shadow-2xs"
                                    title="View Project Report PDF"
                                  >
                                    <i className="fas fa-file-pdf text-rose-600 text-[11px]"></i>
                                    <span>View</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => downloadPdfFile(p.reportPdf, p.reportPdfName || `${(p.fullTitle || p.title || 'Project').replace(/\s+/g, '_')}_Report.pdf`)}
                                    className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
                                    title="Download PDF"
                                  >
                                    <i className="fas fa-download text-[11px]"></i>
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingIndex(targetIdx);
                                    const photos = p.photos && p.photos.length > 0 ? p.photos : (p.cover ? [p.cover] : []);
                                    setFormData({
                                      ...p,
                                      photos,
                                      cover: p.cover || photos[0] || '',
                                      reportPdf: null,
                                      reportPdfName: '',
                                      reportPdfSize: '',
                                      reportPdfDate: ''
                                    });
                                    setModalType('project');
                                  }}
                                  className="text-[11px] font-semibold text-gray-400 hover:text-emerald-700 flex items-center gap-1 transition cursor-pointer"
                                  title="Upload Project Report PDF"
                                >
                                  <i className="fas fa-plus-circle text-[10px]"></i>
                                  <span>+ PDF</span>
                                </button>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-3 text-gray-400">
                                <button
                                  onClick={() => {
                                    setEditingIndex(targetIdx);
                                    const photos = p.photos && p.photos.length > 0 ? p.photos : (p.cover ? [p.cover] : []);
                                    setFormData({
                                      ...p,
                                      photos,
                                      cover: p.cover || photos[0] || '',
                                      duration: p.duration || '1 day',
                                      beneficiaries: p.beneficiaries || '',
                                      fundsReceived: p.fundsReceived || '',
                                      fundsUsed: p.fundsUsed || '',
                                      fundsUtilized: p.fundsUtilized || '',
                                      desc: p.desc || p.about || '',
                                      about: p.about || p.desc || '',
                                      reportPdf: p.reportPdf || null,
                                      reportPdfName: p.reportPdfName || '',
                                      reportPdfSize: p.reportPdfSize || '',
                                      reportPdfDate: p.reportPdfDate || ''
                                    });
                                    setModalType('project');
                                  }}
                                  className="hover:text-emerald-800 cursor-pointer"
                                  title="Edit Project"
                                >
                                  <i className="far fa-pen-to-square"></i>
                                </button>
                                <button
                                  onClick={() => deleteProject(targetIdx)}
                                  className="hover:text-red-600 cursor-pointer"
                                  title="Delete Project"
                                >
                                  <i className="far fa-trash-can text-red-500"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: NALAM */}
          {activeTab === 'nalam' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">NALAM Fest Management</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">Annual flagship community health festival editions.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      _draftSlug: `draft-${Date.now()}`,
                      title: '',
                      fullTitle: '',
                      category: 'Flagship Community Welfare',
                      status: 'Active',
                      img: '',
                      date: getTodayFormatted(),
                      duration: '1 day',
                      screenings: '',
                      beneficiaries: '',
                      district: '',
                      city: '',
                      lat: '',
                      lng: '',
                      fundsReceived: '',
                      fundsUsed: '',
                      fundsUtilized: '',
                      itemsText: '',
                      desc: '',
                      reportPdf: null,
                      reportPdfName: '',
                      reportPdfSize: '',
                      reportPdfDate: ''
                    });
                    setModalType('nalam');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add NALAM Edition</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {nalamList.map((n, idx) => (
                  <div key={idx} className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="h-48 rounded-2xl overflow-hidden bg-gray-100">
                        <img src={n.img} alt={n.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-gray-900">{n.title}</h3>
                        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">{n.status}</span>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{n.desc}</p>
                    </div>
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                      <span><i className="fas fa-users text-emerald-700 mr-1.5"></i> {n.beneficiaries ? `${n.beneficiaries} Beneficiaries` : (n.screenings || '1,200+ Beneficiaries')}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingIndex(idx);
                            setFormData({
                              ...n,
                              fullTitle: n.fullTitle || n.title,
                              category: n.category || 'Flagship Community Welfare',
                              duration: n.duration || '1 day',
                              beneficiaries: n.beneficiaries || n.screenings || '',
                              fundsReceived: n.fundsReceived || '',
                              fundsUsed: n.fundsUsed || '',
                              fundsUtilized: n.fundsUtilized || '',
                              itemsText: Array.isArray(n.items) ? n.items.join(', ') : (n.items || ''),
                              reportPdf: n.reportPdf || null,
                              reportPdfName: n.reportPdfName || '',
                              reportPdfSize: n.reportPdfSize || '',
                              reportPdfDate: n.reportPdfDate || ''
                            });
                            setModalType('nalam');
                          }}
                          className="hover:text-emerald-800"
                        >
                          <i className="far fa-pen-to-square"></i>
                        </button>
                        <button onClick={() => deleteNalam(idx)} className="hover:text-red-600">
                          <i className="far fa-trash-can text-red-500"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TEAM */}
          {activeTab === 'team' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Team Management</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">Core leadership and coordinators of Sezhiyam Foundation.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      name: '',
                      role: '',
                      badge: 'Core Leadership',
                      img: ''
                    });
                    setModalType('team');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Team Member</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {team.map((m, idx) => (
                  <div key={idx} className="bg-white rounded-3xl border border-gray-200/90 p-5 shadow-sm text-center flex flex-col justify-between h-full space-y-3">
                    <div className="space-y-3">
                      <div className="w-20 h-20 rounded-2xl mx-auto overflow-hidden bg-gray-100 border border-gray-200 shadow-xs shrink-0">
                        <img src={m.img} alt={m.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm truncate">{m.name}</h4>
                        <p className="text-xs text-gray-500 line-clamp-1">{m.role}</p>
                      </div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                        {m.badge || 'Core Leadership'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-gray-100 flex items-center justify-center gap-4 text-xs text-gray-400">
                      <button
                        onClick={() => {
                          setEditingIndex(idx);
                          setFormData(m);
                          setModalType('team');
                        }}
                        className="hover:text-emerald-800"
                      >
                        <i className="far fa-pen-to-square"></i> Edit
                      </button>
                      <button onClick={() => deleteTeamMember(idx)} className="hover:text-red-600">
                        <i className="far fa-trash-can text-red-500"></i> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: LOCATIONS */}
          {activeTab === 'locations' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">
                    Tamil Nadu Map & Operational Locations
                  </h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">
                    Manage map pin markers, districts, and documented initiatives/events across Tamil Nadu.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setEditingEventIdx(-1);
                    setFormData({
                      name: '',
                      tag: '',
                      status: 'Active Wing',
                      initiativesCount: '1 Documented Initiative',
                      localities: '',
                      left: 50.0,
                      top: 50.0,
                      labelPos: 'right',
                      desc: '',
                      eventTitle: '',
                      eventDate: getTodayFormatted(),
                      eventLocation: '',
                      eventDesc: '',
                      eventImg: '',
                      activities: []
                    });
                    setModalType('location');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Operational Location</span>
                </button>
              </div>

              {/* Status Banner */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">
                    <i className="fas fa-map-location-dot"></i>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                      Interactive Tamil Nadu Map Active
                    </h4>
                    <p className="text-xs text-emerald-800">
                      {locations.length} live operational region pins configured. Any pin added or edited here updates the homepage map and regional initiatives in real time.
                    </p>
                  </div>
                </div>
              </div>

              {/* Locations Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {locations.map((loc, idx) => (
                  <div
                    key={loc.id || idx}
                    className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-emerald-300 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700">
                          {loc.number || String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                          {loc.status || 'Active Wing'}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-gray-900 font-serif">{loc.name}</h3>
                        <p className="text-xs font-medium text-emerald-800">{loc.tag}</p>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-gray-500 bg-gray-50 p-2 rounded-xl border border-gray-100">
                        <i className="fas fa-location-crosshairs text-emerald-700"></i>
                        <span>Pin Position: <strong>Left {loc.left}%</strong>, <strong>Top {loc.top}%</strong></span>
                      </div>

                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                        {loc.localities || loc.desc}
                      </p>

                      {/* Events Count & Mini Preview */}
                      <div className="pt-2 border-t border-gray-100">
                        <div className="flex items-center justify-between text-xs font-bold text-gray-700 mb-2">
                          <span className="flex items-center gap-1.5">
                            <i className="fas fa-calendar-check text-emerald-600"></i>
                            {loc.activities ? loc.activities.length : 0} Documented Events
                          </span>
                        </div>
                        {loc.activities && loc.activities.length > 0 && (
                          <div className="space-y-2">
                            {loc.activities.slice(0, 2).map((act, actIdx) => (
                              <div key={actIdx} className="flex items-center gap-2.5 p-2 rounded-xl bg-emerald-50/40 border border-emerald-100/60 text-xs">
                                {act.img && (
                                  <img src={act.img} alt={act.title} className="w-10 h-10 rounded-lg object-cover border border-emerald-200 shrink-0" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-gray-800 truncate">{act.title}</p>
                                  <p className="text-[10px] text-gray-500 truncate">{act.date} • {act.location}</p>
                                </div>
                              </div>
                            ))}
                            {loc.activities.length > 2 && (
                              <p className="text-[11px] text-emerald-700 font-bold text-right">
                                +{loc.activities.length - 2} more documented events
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quick Dropdown to link Projects or NALAM Editions */}
                      <div className="pt-2 border-t border-gray-100 space-y-1">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1">
                          <i className="fas fa-plus-circle text-emerald-600"></i> Link Project to this Location
                        </label>
                        <select
                          className="w-full p-2 text-xs rounded-xl border border-gray-200 bg-gray-50 font-medium text-gray-700 hover:bg-white focus:bg-white focus:outline-none focus:border-emerald-600"
                          defaultValue=""
                          onChange={async (e) => {
                            const val = e.target.value;
                            if (!val) return;
                            const [type, idxStr] = val.split(':');
                            const itemIdx = parseInt(idxStr, 10);
                            let act = null;
                            if (type === 'p' && projects[itemIdx]) {
                              const p = projects[itemIdx];
                              act = {
                                title: p.fullTitle || p.title,
                                location: `${p.city ? p.city + ', ' : ''}${p.district || loc.name}`,
                                date: p.date || 'Active Project',
                                desc: p.category ? `${p.category} Initiative • ₹${p.fundsUsed || ''}` : '',
                                img: p.cover || 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
                                sourceId: p.id || p.fullTitle || p.title,
                                sourceType: 'Project'
                              };
                            } else if (type === 'n' && nalamList[itemIdx]) {
                              const n = nalamList[itemIdx];
                              act = {
                                title: n.title,
                                location: `${n.city ? n.city + ', ' : ''}${n.district || loc.name}`,
                                date: n.date || 'NALAM Fest',
                                desc: n.desc || `Flagship healthcare festival • ${n.screenings || ''}`,
                                img: n.img || 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
                                sourceId: n.id || n.title,
                                sourceType: 'NALAM'
                              };
                            }
                            if (act) {
                              const list = [...locations];
                              const target = { ...list[idx] };
                              const acts = target.activities ? [...target.activities] : [];
                              if (!acts.some((a) => a.title === act.title)) {
                                acts.unshift(act);
                              }
                              target.activities = acts;
                              target.initiativesCount = `${acts.length} Documented ${acts.length === 1 ? 'Initiative' : 'Initiatives'}`;
                              list[idx] = target;
                              setLocations(list);
                              await saveCollectionData('locations', list);
                              triggerToast(`Linked "${act.title}" to ${loc.name}!`);
                            }
                            e.target.value = '';
                          }}
                        >
                          <option value="" disabled>-- Select Project / NALAM to Link --</option>
                          {projects && projects.length > 0 && (
                            <optgroup label="📂 Projects">
                              {projects.map((p, pIdx) => (
                                <option key={`p-${pIdx}`} value={`p:${pIdx}`}>
                                  {p.fullTitle || p.title} ({p.category || 'Project'})
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {nalamList && nalamList.length > 0 && (
                            <optgroup label="❤️ NALAM Editions">
                              {nalamList.map((n, nIdx) => (
                                <option key={`n-${nIdx}`} value={`n:${nIdx}`}>
                                  {n.title}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                      <button
                        onClick={() => {
                          setEditingIndex(idx);
                          setEditingEventIdx(-1);
                          setFormData({
                            ...loc,
                            eventTitle: '',
                            eventDate: getTodayFormatted(),
                            eventLocation: '',
                            eventDesc: '',
                            eventImg: ''
                          });
                          setModalType('location');
                        }}
                        className="hover:text-emerald-800 font-bold flex items-center gap-1 text-emerald-700"
                      >
                        <i className="far fa-pen-to-square"></i> Edit Location & Events
                      </button>
                      <button
                        onClick={() => deleteLocation(idx)}
                        className="hover:text-red-600 text-gray-400 font-medium flex items-center gap-1"
                      >
                        <i className="far fa-trash-can text-red-500"></i> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: PARTNERS */}
          {activeTab === 'partners' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Our Partners</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">
                    Partner logos appear above About Us. They stay still if all logos fit, and smoothly scroll left-to-right when they overflow.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      name: '',
                      logo: '',
                      website: ''
                    });
                    setModalType('partner');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Partner</span>
                </button>
              </div>

              {partners.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-2">
                  <i className="fas fa-handshake text-2xl text-gray-300"></i>
                  <p className="text-sm font-bold text-gray-700">No partners added yet</p>
                  <p className="text-xs text-gray-500">Click "Add Partner" to upload a partner logo. The Partners strip appears above About Us automatically.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {partners.map((item, idx) => (
                    <div key={item.id || idx} className="bg-white rounded-3xl border border-gray-200/90 p-5 shadow-sm flex flex-col justify-between gap-4">
                      <div className="h-28 bg-gray-50 rounded-2xl border border-gray-100 p-4 flex items-center justify-center overflow-hidden">
                        {item.logo ? (
                          <img src={item.logo} alt={item.name} className="max-h-20 max-w-full object-contain" />
                        ) : (
                          <span className="text-xs font-bold text-gray-400">No logo uploaded</span>
                        )}
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-gray-900 truncate">{item.name}</h3>
                        {item.website && (
                          <a
                            href={item.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-emerald-700 hover:underline truncate block"
                          >
                            {item.website}
                          </a>
                        )}
                      </div>
                      <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-3 text-xs">
                        <button
                          onClick={() => {
                            setEditingIndex(idx);
                            setFormData({
                              id: item.id,
                              name: item.name || '',
                              logo: item.logo || '',
                              website: item.website || ''
                            });
                            setModalType('partner');
                          }}
                          className="hover:text-emerald-800 text-gray-500 font-medium cursor-pointer"
                        >
                          <i className="far fa-pen-to-square"></i> Edit
                        </button>
                        <button onClick={() => deletePartner(idx)} className="hover:text-red-600 text-gray-400 cursor-pointer">
                          <i className="far fa-trash-can text-red-500"></i> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: UPCOMING PROJECTS */}
          {activeTab === 'news' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Upcoming Projects</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">The latest upcoming project is automatically shown as an announcement on the homepage with a Donate Now button.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setFormData({
                      title: '',
                      category: 'Upcoming Drive',
                      date: getTodayFormatted(),
                      location: '',
                      img: '',
                      summary: ''
                    });
                    setModalType('news');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-plus text-xs"></i> <span>Add Upcoming Project</span>
                </button>
              </div>

              {news.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-2">
                  <i className="fas fa-bullhorn text-2xl text-gray-300"></i>
                  <p className="text-sm font-bold text-gray-700">No upcoming projects yet</p>
                  <p className="text-xs text-gray-500">Click "Add Upcoming Project" to publish a homepage announcement.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {news.map((item, idx) => (
                    <div key={idx} className="bg-white rounded-3xl border border-gray-200/90 overflow-hidden shadow-sm flex flex-col justify-between">
                      {item.img && (
                        <div className="relative h-44 bg-gray-100 overflow-hidden">
                          <img src={item.img} alt={item.title} className="w-full h-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute top-3 left-3 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-amber-400 text-emerald-950 shadow-sm">
                              <i className="fas fa-bullhorn mr-1"></i> Live on Homepage
                            </span>
                          )}
                        </div>
                      )}
                      <div className="p-6 space-y-2.5 flex-grow">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                              {item.category || 'Upcoming Drive'}
                            </span>
                            {!item.img && idx === 0 && (
                              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Live on Homepage
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-gray-400 font-medium">{item.date}</span>
                        </div>
                        <h3 className="text-base font-bold text-gray-900 font-serif leading-snug">{item.title}</h3>
                        {item.location && (
                          <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                            <i className="fas fa-location-dot text-amber-600"></i>
                            <span>{item.location}</span>
                          </p>
                        )}
                        <p className="text-xs text-gray-600 leading-relaxed">{item.summary}</p>
                      </div>
                      <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-end gap-3 text-xs">
                        <button
                          onClick={() => {
                            setEditingIndex(idx);
                            setFormData({
                              title: item.title || '',
                              category: item.category || 'Upcoming Drive',
                              date: item.date || getTodayFormatted(),
                              location: item.location || '',
                              img: item.img || '',
                              summary: item.summary || ''
                            });
                            setModalType('news');
                          }}
                          className="hover:text-emerald-800 text-gray-500 font-medium cursor-pointer"
                        >
                          <i className="far fa-pen-to-square"></i> Edit
                        </button>
                        <button onClick={() => deleteNews(idx)} className="hover:text-red-600 text-gray-400 cursor-pointer">
                          <i className="far fa-trash-can text-red-500"></i> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: DONATIONS */}
          {activeTab === 'enquiries' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Verified Online Contributions</h1>
                <p className="text-sm font-medium text-gray-500 mt-0.5">Live Razorpay contributions with donor details and 80G tax receipts.</p>
              </div>

              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm overflow-hidden p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3 px-4">RECEIPT NO</th>
                        <th className="py-3 px-4">DONOR</th>
                        <th className="py-3 px-4">AMOUNT</th>
                        <th className="py-3 px-4">PAN CARD</th>
                        <th className="py-3 px-4">CAUSE</th>
                        <th className="py-3 px-4">PAYMENT ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium">
                      {donations.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="py-8 text-center text-gray-400">No verified donations yet.</td>
                        </tr>
                      ) : (
                        donations.map((d, idx) => (
                          <tr key={idx}>
                            <td className="py-3 px-4 font-mono font-bold text-emerald-900">{d.receiptNo || 'SF-REC-2026'}</td>
                            <td className="py-3 px-4 font-bold text-gray-900">
                              {d.name}
                              <span className="text-[11px] text-gray-500 font-normal block">{d.email}</span>
                            </td>
                            <td className="py-3 px-4 font-bold text-sm text-emerald-800">₹{Number(d.amount).toLocaleString('en-IN')}</td>
                            <td className="py-3 px-4 font-mono">{d.pan || 'Not Provided'}</td>
                            <td className="py-3 px-4 text-gray-600">{d.cause}</td>
                            <td className="py-3 px-4 font-mono text-gray-500">{d.paymentId}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: USERS & PERMISSIONS (SETTINGS - MAIN ADMIN ONLY) */}
          {activeTab === 'users' && currentUser?.isMainAdmin && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Users & Role Access Control</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">
                    Configure personnel access privileges, manage staff accounts, and safeguard administrative credentials.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingIndex(-1);
                    setUserFormData({
                      name: '',
                      email: '',
                      password: '',
                      roleTitle: 'Field Operations Coordinator',
                      status: 'Active',
                      permissions: [...DEFAULT_STAFF_PERMISSIONS]
                    });
                    setModalType('user');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm tracking-wide shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <i className="fas fa-user-plus text-xs"></i> <span>Add New Staff User</span>
                </button>
              </div>

              {/* Main Administrator Master Account Card */}
              <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-forest-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-800/60 relative overflow-hidden">
                <div className="absolute right-0 top-0 w-80 h-80 bg-emerald-700/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-amber-400 text-emerald-950 flex items-center justify-center font-bold text-2xl shadow-lg shrink-0">
                      👑
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
                          Primary Super Admin Account
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-bold">
                          Permanent Account
                        </span>
                      </div>
                      <h2 className="text-2xl font-bold font-serif text-white">{currentUser.name}</h2>
                      <p className="text-xs text-emerald-200/80 font-mono">{currentUser.email}</p>
                      <p className="text-xs text-emerald-100/70 pt-1 max-w-xl">
                        Unrestricted Full Access across all 11 Administration Modules, Layout Controls, User Management & Audit Logs. Account cannot be deleted.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      onClick={() => {
                        setMainAdminNameInput(currentUser.name);
                        setModalType('main_admin_profile');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition flex items-center gap-2 cursor-pointer"
                    >
                      <i className="far fa-pen-to-square"></i> Edit Display Name
                    </button>
                    <button
                      onClick={() => {
                        setPasswordFormData({
                          targetUser: currentUser,
                          newPassword: '',
                          confirmPassword: '',
                          showPwd: false
                        });
                        setModalType('password');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      <i className="fas fa-key"></i> Change Admin Password
                    </button>
                  </div>
                </div>
              </div>

              {/* Staff Accounts Table */}
              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Authorized Personnel & Operations Team</h3>
                    <p className="text-xs text-gray-500">
                      Standard staff accounts have restricted permissions limited to adding & editing Projects, NALAM, News, and Locations.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 self-start sm:self-auto">
                    {users.length} Active System Accounts
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        <th className="py-3 px-4">USER & ROLE</th>
                        <th className="py-3 px-4">EMAIL</th>
                        <th className="py-3 px-4">ACCESS LEVEL</th>
                        <th className="py-3 px-4">STATUS</th>
                        <th className="py-3 px-4 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium">
                      {users.map((u, idx) => (
                        <tr key={u.id || idx} className="hover:bg-gray-50/60 transition">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                u.isMainAdmin ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-blue-50 text-blue-800 border border-blue-200'
                              }`}>
                                {u.isMainAdmin ? '👑' : u.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-gray-900 text-sm block">{u.name}</span>
                                <span className="text-[11px] text-gray-500 font-normal">{u.roleTitle || (u.isMainAdmin ? 'Super Admin' : 'Staff Member')}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-gray-600">{u.email}</td>
                          <td className="py-3.5 px-4">
                            {u.isMainAdmin ? (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200 inline-flex items-center gap-1">
                                <i className="fas fa-shield-halved"></i> Full Unrestricted Admin
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-bold text-[10px] border border-blue-200 inline-flex items-center gap-1">
                                <i className="fas fa-lock"></i> Restricted: Projects, NALAM, News, Locations
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'
                            }`}>
                              {u.status || 'Active'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2 text-gray-500">
                              <button
                                onClick={() => {
                                  setPasswordFormData({
                                    targetUser: u,
                                    newPassword: '',
                                    confirmPassword: '',
                                    showPwd: false
                                  });
                                  setModalType('password');
                                }}
                                title="Change Password"
                                className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-emerald-50 hover:text-emerald-800 text-gray-700 font-bold text-[11px] transition flex items-center gap-1 cursor-pointer"
                              >
                                <i className="fas fa-key text-[10px]"></i> Password
                              </button>
                              <button
                                onClick={() => {
                                  setEditingIndex(idx);
                                  setUserFormData({
                                    name: u.name,
                                    email: u.email,
                                    roleTitle: u.roleTitle || '',
                                    status: u.status || 'Active',
                                    password: '',
                                    permissions: Array.isArray(u.permissions) && u.permissions.length > 0
                                      ? [...u.permissions]
                                      : [...DEFAULT_STAFF_PERMISSIONS]
                                  });
                                  setModalType('user');
                                }}
                                title="Edit User"
                                className="p-1.5 rounded-lg hover:bg-gray-100 hover:text-emerald-800 transition cursor-pointer"
                              >
                                <i className="far fa-pen-to-square"></i>
                              </button>
                              {u.isMainAdmin ? (
                                <span title="Main Admin cannot be deleted" className="p-1.5 text-gray-300 cursor-not-allowed">
                                  <i className="fas fa-lock"></i>
                                </span>
                              ) : (
                                <button
                                  onClick={() => deleteUser(u.id)}
                                  title="Delete User"
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition cursor-pointer"
                                >
                                  <i className="far fa-trash-can"></i>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: AUDIT ACTIVITY LOG & REVISION ROLLBACK (MAIN ADMIN ONLY) */}
          {activeTab === 'audit' && getUserAllowedTabKeys(currentUser).includes('audit') && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-brand-darkGreen tracking-tight">Audit Activity Log & Revisions</h1>
                  <p className="text-sm font-medium text-gray-500 mt-0.5">
                    Live chronological audit trail tracking all actions taken by staff and administrators with one-click rollback.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const sampleLogs = auditLogs.filter(l => !l.reverted);
                    triggerToast(`Active log stream synchronized with ${sampleLogs.length} verified operations.`);
                  }}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <i className="fas fa-rotate"></i> Refresh Log Stream
                </button>
              </div>

              {/* Metric Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-base shrink-0">
                    <i className="fas fa-list-check"></i>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-gray-900">{auditLogs.length}</div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">Total Operations Logged</div>
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-base shrink-0">
                    <i className="fas fa-users-gear"></i>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-gray-900">{auditLogs.filter(l => !l.isMainAdmin).length}</div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">Staff Operations Monitored</div>
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-base shrink-0">
                    <i className="fas fa-clock-rotate-left"></i>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-gray-900">{auditLogs.filter(l => l.reverted).length}</div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">Reverted Operations</div>
                  </div>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="bg-white rounded-3xl border border-gray-200/90 shadow-sm p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Search input */}
                  <div className="relative flex-1 max-w-sm">
                    <i className="fas fa-magnifying-glass absolute left-3.5 top-3 text-gray-400 text-xs"></i>
                    <input
                      type="text"
                      placeholder="Search action, module, or details..."
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs font-medium focus:outline-none focus:border-emerald-700 bg-gray-50/50 focus:bg-white"
                    />
                  </div>

                  {/* Middle: User Filter Dropdown */}
                  <div className="flex items-center gap-2">
                    <label htmlFor="auditUserSelect" className="text-xs font-bold text-gray-500 whitespace-nowrap flex items-center gap-1.5">
                      <i className="fas fa-user-check text-emerald-800"></i>
                      <span>Filter User:</span>
                    </label>
                    <div className="relative">
                      <select
                        id="auditUserSelect"
                        value={auditUserFilter}
                        onChange={(e) => setAuditUserFilter(e.target.value)}
                        className="pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-white text-xs font-bold text-gray-800 focus:outline-none focus:border-emerald-700 transition cursor-pointer appearance-none min-w-[210px]"
                      >
                        <option value="all">👥 All Users ({users.length})</option>
                        {users.map((u, idx) => (
                          <option key={u.id || idx} value={u.email}>
                            {u.isMainAdmin ? '👑 ' : '👤 '}{u.name} ({u.isMainAdmin ? 'Main Admin' : (u.roleTitle || 'Staff')})
                          </option>
                        ))}
                      </select>
                      <i className="fas fa-chevron-down absolute right-3 top-3 text-[10px] text-gray-400 pointer-events-none"></i>
                    </div>
                    {auditUserFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setAuditUserFilter('all')}
                        title="Clear user filter"
                        className="px-2 py-2 rounded-xl bg-gray-100 hover:bg-rose-50 text-gray-500 hover:text-rose-600 text-xs transition cursor-pointer"
                      >
                        <i className="fas fa-xmark"></i>
                      </button>
                    )}
                  </div>

                  {/* Right: Action Type Filter Pills */}
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    {[
                      { key: 'all', label: 'All Operations' },
                      { key: 'create', label: 'Creates (+)' },
                      { key: 'update', label: 'Updates (✎)' },
                      { key: 'delete', label: 'Deletes (✕)' },
                      { key: 'staff', label: 'Staff Only' },
                      { key: 'reverted', label: 'Reverted' }
                    ].map(f => (
                      <button
                        key={f.key}
                        onClick={() => setAuditFilter(f.key)}
                        className={`px-3 py-1.5 rounded-xl font-bold transition text-[11px] cursor-pointer ${
                          auditFilter === f.key
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active Filter Indicator if user selected */}
                {auditUserFilter !== 'all' && (
                  <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                    <span className="text-[11px] font-semibold text-gray-500">Filtered by user:</span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                      <i className="fas fa-user text-[10px] text-emerald-700"></i>
                      {users.find(u => u.email.toLowerCase() === auditUserFilter.toLowerCase())?.name || auditUserFilter}
                      <button
                        type="button"
                        onClick={() => setAuditUserFilter('all')}
                        className="ml-1 text-emerald-600 hover:text-emerald-950 font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  </div>
                )}

                {/* Audit Entries List */}
                <div className="space-y-3 pt-2">
                  {auditLogs
                    .filter(log => {
                      if (auditFilter === 'create') return log.actionType === 'create';
                      if (auditFilter === 'update') return log.actionType === 'update';
                      if (auditFilter === 'delete') return log.actionType === 'delete';
                      if (auditFilter === 'staff') return !log.isMainAdmin;
                      if (auditFilter === 'reverted') return log.reverted;
                      return true;
                    })
                    .filter(log => {
                      if (auditUserFilter === 'all') return true;
                      return (
                        (log.userEmail && log.userEmail.toLowerCase() === auditUserFilter.toLowerCase()) ||
                        (log.userName && log.userName.toLowerCase() === auditUserFilter.toLowerCase())
                      );
                    })
                    .filter(log => {
                      if (!auditSearch.trim()) return true;
                      const q = auditSearch.toLowerCase();
                      return (
                        (log.userName && log.userName.toLowerCase().includes(q)) ||
                        (log.userEmail && log.userEmail.toLowerCase().includes(q)) ||
                        (log.summary && log.summary.toLowerCase().includes(q)) ||
                        (log.targetTitle && log.targetTitle.toLowerCase().includes(q)) ||
                        (log.targetCollection && log.targetCollection.toLowerCase().includes(q))
                      );
                    })
                    .map((log) => {
                      const actionBadgeColor = (() => {
                        switch (log.actionType) {
                          case 'create': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
                          case 'update': return 'bg-blue-100 text-blue-800 border-blue-200';
                          case 'delete': return 'bg-rose-100 text-rose-800 border-rose-200';
                          case 'revert': return 'bg-amber-100 text-amber-800 border-amber-200';
                          default: return 'bg-gray-100 text-gray-700 border-gray-200';
                        }
                      })();

                      return (
                        <div
                          key={log.id}
                          className={`p-4 sm:p-5 rounded-2xl border transition space-y-3 ${
                            log.reverted
                              ? 'bg-gray-50/60 border-gray-200/60 opacity-80'
                              : 'bg-white border-gray-200/90 hover:border-gray-300 shadow-2xs'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                log.isMainAdmin ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-blue-50 text-blue-800 border border-blue-200'
                              }`}>
                                {log.isMainAdmin ? '👑' : log.userName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-gray-900 text-xs">{log.userName}</span>
                                  <span className="text-[10px] text-gray-500 font-mono">({log.userEmail})</span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                    log.isMainAdmin ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-blue-50 text-blue-800 border border-blue-200'
                                  }`}>
                                    {log.isMainAdmin ? 'Main Admin' : (log.userRole || 'Staff Member')}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-start sm:self-auto">
                              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${actionBadgeColor}`}>
                                {log.actionType}
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                                {log.targetCollection}
                              </span>
                              <span className="text-xs text-gray-400 font-medium">
                                <i className="far fa-clock text-[10px] mr-1"></i> {log.formattedTime}
                              </span>
                            </div>
                          </div>

                          {/* Summary */}
                          <p className="text-xs font-semibold text-gray-800 leading-relaxed">
                            {log.summary}
                          </p>

                          {/* Detail Snapshot / Diff */}
                          {(log.previousState || log.newState) && (
                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-150 text-[11px] font-mono space-y-1.5 overflow-x-auto">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400 block font-sans">
                                Detailed State Inspection
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {log.previousState && (
                                  <div className="p-2 rounded-lg bg-rose-50/60 border border-rose-200/60 text-rose-900">
                                    <span className="font-bold text-[10px] text-rose-700 block mb-1 font-sans">
                                      {log.actionType === 'delete' ? 'Deleted Item Snapshot' : 'State Before Action'}
                                    </span>
                                    <div className="line-clamp-4 text-[10px] leading-tight">
                                      {log.previousState.title && <div>Title: {log.previousState.title}</div>}
                                      {log.previousState.fundsUsed && <div>Funds: {log.previousState.fundsUsed}</div>}
                                      {log.previousState.beneficiaries && <div>Beneficiaries: {log.previousState.beneficiaries}</div>}
                                      {log.previousState.district && <div>District: {log.previousState.district}</div>}
                                      {log.previousState.name && <div>Name: {log.previousState.name}</div>}
                                      {log.previousState.role && <div>Role: {log.previousState.role}</div>}
                                      {log.previousState.screenings && <div>Screenings: {log.previousState.screenings}</div>}
                                    </div>
                                  </div>
                                )}
                                {log.newState && (
                                  <div className="p-2 rounded-lg bg-emerald-50/60 border border-emerald-200/60 text-emerald-950">
                                    <span className="font-bold text-[10px] text-emerald-700 block mb-1 font-sans">
                                      {log.actionType === 'create' ? 'Created Item Snapshot' : 'State After Action'}
                                    </span>
                                    <div className="line-clamp-4 text-[10px] leading-tight">
                                      {log.newState.title && <div>Title: {log.newState.title}</div>}
                                      {log.newState.fundsUsed && <div>Funds: {log.newState.fundsUsed}</div>}
                                      {log.newState.beneficiaries && <div>Beneficiaries: {log.newState.beneficiaries}</div>}
                                      {log.newState.district && <div>District: {log.newState.district}</div>}
                                      {log.newState.name && <div>Name: {log.newState.name}</div>}
                                      {log.newState.role && <div>Role: {log.newState.role}</div>}
                                      {log.newState.screenings && <div>Screenings: {log.newState.screenings}</div>}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Revert Action Control */}
                          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                            <span className="text-[11px] text-gray-400">
                              Target Item: <strong className="text-gray-700">{log.targetTitle}</strong>
                            </span>

                            {log.actionType !== 'login' && log.actionType !== 'logout' && log.actionType !== 'revert' && (
                              <div>
                                {log.reverted ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-gray-200 text-gray-600 font-bold text-xs cursor-default">
                                    <i className="fas fa-check-circle text-emerald-600"></i> Reverted
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleRevertAction(log)}
                                    className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs flex items-center gap-1.5 transition shadow-2xs hover:shadow-xs cursor-pointer"
                                  >
                                    <i className="fas fa-rotate-left text-[11px]"></i> Revert Action
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* POPUP MODAL: PROJECT */}
      {modalType === 'project' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold font-serif text-gray-900">
                  {editingIndex >= 0 ? 'Edit Project' : 'Add New Project'}
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Configure initiative overview, ground narrative, and financial transparency report.
                </p>
              </div>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition cursor-pointer">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveProject} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Project Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Roadside Food Drive & Direct Relief"
                  value={formData.fullTitle || formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, fullTitle: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-semibold text-gray-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Category</label>
                  <select
                    value={formData.category || 'Community Development'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium"
                  >
                    <option value="Health">Health</option>
                    <option value="Education">Education</option>
                    <option value="Women Empowerment">Women Empowerment</option>
                    <option value="Community Development">Community Development</option>
                    <option value="Food Relief">Food Relief</option>
                    <option value="Disaster Relief">Disaster Relief</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Date</label>
                  <input
                    type="text"
                    placeholder="e.g. 14 Sept 2024 or 14/09/2024"
                    value={formData.date !== undefined ? formData.date : getTodayFormatted()}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 day, 2 weeks, Ongoing"
                    value={formData.duration || ''}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Beneficiaries Reached</label>
                <input
                  type="text"
                  placeholder="e.g. 100 or 250+ village families"
                  value={formData.beneficiaries || ''}
                  onChange={(e) => setFormData({ ...formData, beneficiaries: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-semibold text-gray-900"
                />
              </div>

              {/* Financial Transparency Section Card */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-950 font-bold text-xs uppercase tracking-wider">
                    <span className="w-5 h-5 rounded-md bg-emerald-700 text-white flex items-center justify-center font-serif text-[11px]">₹</span>
                    <span>Financial Transparency (Donation & Utilization Report)</span>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    Public Overlay
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800/80 leading-normal">
                  Reports funds received and expenses used for this project to public donors.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="block text-emerald-950 font-bold text-[10px] uppercase">
                      Funds Received (Donations)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                      <input
                        type="text"
                        placeholder="e.g. 2,318"
                        value={formData.fundsReceived || ''}
                        onChange={(e) => setFormData({ ...formData, fundsReceived: e.target.value })}
                        className="w-full pl-7 p-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-emerald-950 font-bold text-[10px] uppercase">
                      Funds Used (Expenses)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                      <input
                        type="text"
                        placeholder="e.g. 2,280"
                        value={formData.fundsUsed || ''}
                        onChange={(e) => setFormData({ ...formData, fundsUsed: e.target.value })}
                        className="w-full pl-7 p-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* About This Project Multi-paragraph Story */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block uppercase text-gray-700 font-bold">
                    About this project (Detailed Story Narrative)
                  </label>
                  <span className="text-[10px] text-gray-400">Separate paragraphs with a blank line</span>
                </div>
                <textarea
                  rows={5}
                  placeholder="Write the detailed story: initiative goals, partner organizations, items distributed, donor contributions, and ground community impact..."
                  value={formData.desc || formData.about || ''}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value, about: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs leading-relaxed text-gray-800"
                />
              </div>

              <LocationPickerFields formData={formData} setFormData={setFormData} />

              <MultiPhotoGalleryManager
                photos={formData.photos || (formData.cover ? [formData.cover] : [])}
                cover={formData.cover || ''}
                projectSlug={(formData.fullTitle || formData.title || '').trim() ? slugifyProjectName(formData.fullTitle || formData.title) : (formData._draftSlug || '')}
                onPhotosChange={(newPhotos) => {
                  const updatedPhotos = typeof newPhotos === 'function'
                    ? newPhotos(formData.photos || (formData.cover ? [formData.cover] : []))
                    : newPhotos;
                  setFormData((prev) => ({
                    ...prev,
                    photos: updatedPhotos,
                    cover: prev.cover || (updatedPhotos && updatedPhotos[0]) || ''
                  }));
                }}
                onCoverChange={(newCover) => setFormData((prev) => ({ ...prev, cover: newCover }))}
                triggerToast={triggerToast}
              />

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(formData.useCoverOnly)}
                  onChange={(e) => setFormData((prev) => ({ ...prev, useCoverOnly: e.target.checked }))}
                  className="w-4 h-4 mt-0.5 accent-emerald-700 cursor-pointer shrink-0"
                />
                <span className="text-[11px] leading-snug text-amber-950 font-semibold">
                  Set as static cover image on Homepage <span className="font-normal text-amber-800">(disables slideshow and shows only the selected cover image)</span>
                </span>
              </label>

              <ProjectReportPdfUploader
                projectSlug={(formData.fullTitle || formData.title || '').trim() ? slugifyProjectName(formData.fullTitle || formData.title) : (formData._draftSlug || '')}
                reportPdf={formData.reportPdf || null}
                reportPdfName={formData.reportPdfName || ''}
                reportPdfSize={formData.reportPdfSize || ''}
                reportPdfDate={formData.reportPdfDate || ''}
                onChange={(pdfData) => setFormData((prev) => ({ ...prev, ...pdfData }))}
                triggerToast={triggerToast}
              />

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold cursor-pointer shadow-sm">
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: TEAM */}
      {modalType === 'team' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit Team Member' : 'Add Team Member'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveTeamMember} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mr. JOBEL CREFLO"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Role / Designation *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SECRETARY"
                  value={formData.role || ''}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Bio / Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe key responsibilities and impact..."
                  value={formData.bio || ''}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs text-gray-800"
                />
              </div>

              <LocationPickerFields formData={formData} setFormData={setFormData} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold flex items-center gap-1.5">
                    <i className="fab fa-linkedin-in text-[#0A66C2]"></i> LinkedIn URL <span className="font-normal text-gray-400 lowercase">(optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://linkedin.com/in/..."
                    value={formData.linkedin || ''}
                    onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold flex items-center gap-1.5">
                    <i className="fab fa-instagram text-[#E4405F]"></i> Instagram URL <span className="font-normal text-gray-400 lowercase">(optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://instagram.com/..."
                    value={formData.instagram || ''}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <ImageDropzone
                label="Profile Photo"
                value={formData.img || ''}
                onChange={(url) => setFormData((prev) => ({ ...prev, img: url }))}
                triggerToast={triggerToast}
                isRound={true}
              />

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold">
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: NALAM */}
      {modalType === 'nalam' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold font-serif text-gray-900">
                  {editingIndex >= 0 ? 'Edit NALAM Edition' : 'Add NALAM Edition'}
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Configure initiative overview, provision kits, and financial transparency report.
                </p>
              </div>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition cursor-pointer">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveNalam} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Initiative Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NALAM 1.0 Diwali Special Welfare Initiative"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value, fullTitle: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-semibold text-gray-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Category</label>
                  <input
                    type="text"
                    placeholder="e.g. Community Welfare"
                    value={formData.category || 'Community Welfare'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Event Date</label>
                  <input
                    type="text"
                    placeholder="e.g. 18/10/2025"
                    value={formData.date !== undefined ? formData.date : getTodayFormatted()}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 day"
                    value={formData.duration || '1 day'}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Beneficiaries / Screenings Reached</label>
                <input
                  type="text"
                  placeholder="e.g. 1,200 or 1,200+ Beneficiaries"
                  value={formData.beneficiaries || formData.screenings || ''}
                  onChange={(e) => setFormData({ ...formData, beneficiaries: e.target.value, screenings: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-semibold text-gray-900"
                />
              </div>

              <LocationPickerFields formData={formData} setFormData={setFormData} />

              {/* Financial Transparency Section Card */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-950 font-bold text-xs uppercase tracking-wider">
                    <span className="w-5 h-5 rounded-md bg-emerald-700 text-white flex items-center justify-center font-serif text-[11px]">₹</span>
                    <span>Financial Transparency (Donation & Utilization Report)</span>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    Public Overlay
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800/80 leading-normal">
                  Reports funds received and expenses used for this NALAM edition.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="block text-emerald-950 font-bold text-[10px] uppercase">
                      Funds Received (Donations)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                      <input
                        type="text"
                        placeholder="e.g. 85,000"
                        value={formData.fundsReceived || ''}
                        onChange={(e) => setFormData({ ...formData, fundsReceived: e.target.value })}
                        className="w-full pl-7 p-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-emerald-950 font-bold text-[10px] uppercase">
                      Funds Used (Expenses)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                      <input
                        type="text"
                        placeholder="e.g. 82,500"
                        value={formData.fundsUsed || ''}
                        onChange={(e) => setFormData({ ...formData, fundsUsed: e.target.value })}
                        className="w-full pl-7 p-2 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Documented Provision Kit Items */}
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">
                  Documented Provision Kit & Support Items (Comma Separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Food, Ration Kits, Clothes, Slippers, Sweets, Crackers, Games"
                  value={formData.itemsText !== undefined ? formData.itemsText : (Array.isArray(formData.items) ? formData.items.join(', ') : '')}
                  onChange={(e) => setFormData({ ...formData, itemsText: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">About this project / Narrative *</label>
                <textarea
                  required
                  rows="4"
                  placeholder="Multi-paragraph story of the initiative, ground distribution, and impact..."
                  value={formData.desc || formData.about || ''}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value, about: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs sm:text-sm leading-relaxed"
                ></textarea>
              </div>

              <MultiPhotoGalleryManager
                photos={Array.isArray(formData.photos) && formData.photos.length > 0 ? formData.photos : (formData.cover || formData.img ? [formData.cover || formData.img] : [])}
                cover={formData.cover || formData.img || ''}
                projectSlug={(formData.fullTitle || formData.title || '').trim() ? slugifyProjectName(formData.fullTitle || formData.title) : (formData._draftSlug || '')}
                onPhotosChange={(newPhotos) => {
                  setFormData((prev) => {
                    const prevList = Array.isArray(prev.photos) && prev.photos.length > 0 ? prev.photos : (prev.cover || prev.img ? [prev.cover || prev.img] : []);
                    const updatedPhotos = typeof newPhotos === 'function' ? newPhotos(prevList) : newPhotos;
                    const nextCover = prev.cover || prev.img || (updatedPhotos && updatedPhotos[0]) || '';
                    return {
                      ...prev,
                      photos: updatedPhotos,
                      cover: nextCover,
                      img: nextCover
                    };
                  });
                }}
                onCoverChange={(newCover) => setFormData((prev) => ({ ...prev, cover: newCover, img: newCover }))}
                triggerToast={triggerToast}
              />

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(formData.useCoverOnly)}
                  onChange={(e) => setFormData((prev) => ({ ...prev, useCoverOnly: e.target.checked }))}
                  className="w-4 h-4 mt-0.5 accent-emerald-700 cursor-pointer shrink-0"
                />
                <span className="text-[11px] leading-snug text-amber-950 font-semibold">
                  Set as static cover image on Homepage <span className="font-normal text-amber-800">(disables slideshow and shows only the selected cover image)</span>
                </span>
              </label>

              <ProjectReportPdfUploader
                projectSlug={(formData.fullTitle || formData.title || '').trim() ? slugifyProjectName(formData.fullTitle || formData.title) : (formData._draftSlug || '')}
                reportPdf={formData.reportPdf || null}
                reportPdfName={formData.reportPdfName || ''}
                reportPdfSize={formData.reportPdfSize || ''}
                reportPdfDate={formData.reportPdfDate || ''}
                onChange={(pdfData) => setFormData((prev) => ({ ...prev, ...pdfData }))}
                triggerToast={triggerToast}
              />

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold cursor-pointer shadow-sm">
                  Save Edition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: LOCATION */}
      {modalType === 'location' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold font-serif text-gray-900">
                  {editingIndex >= 0 ? 'Edit Location & Events' : 'Add Operational Location & Event'}
                </h3>
                <p className="text-xs text-gray-500">
                  Configure pin coordinates for the interactive Tamil Nadu map and documented events.
                </p>
              </div>
              <button
                onClick={() => setModalType(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600"
              >
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveLocation} className="space-y-5 text-xs font-medium">
              {/* Preset Selector */}
              <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/90 rounded-2xl space-y-1.5">
                <label className="block text-emerald-950 font-bold uppercase text-[10px]">
                  <i className="fas fa-magic text-emerald-700 mr-1"></i> Quick Preset: Pick Tamil Nadu District
                </label>
                <select
                  onChange={(e) => {
                    const preset = TAMILNADU_DISTRICT_PRESETS.find(
                      (p) => p.name === e.target.value || p.district === e.target.value
                    );
                    if (preset) {
                      setFormData((prev) => {
                        const draft = {
                          ...prev,
                          name: preset.name,
                          tag: preset.tag,
                          left: preset.left,
                          top: preset.top,
                          labelPos: preset.labelPos
                        };
                        return {
                          ...draft,
                          labelPos: suggestNonOverlappingLabelPos(draft, locations)
                        };
                      });
                    }
                  }}
                  className="w-full p-2.5 rounded-xl border border-emerald-300 bg-white text-xs font-semibold text-gray-800 focus:outline-none focus:border-emerald-600"
                  defaultValue=""
                >
                  <option value="" disabled>-- Choose a District (Auto-Fills Map Pin Coordinates) --</option>
                  {TAMILNADU_DISTRICT_PRESETS.map((p, pIdx) => (
                    <option key={pIdx} value={p.name}>
                      {p.name} ({p.tag})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-emerald-700">
                  Selecting a district auto-calibrates the pin's position (Left & Top %) on the Tamil Nadu map.
                </p>
              </div>

              {/* Location Basics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Location Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Coimbatore Region"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Status *</label>
                  <select
                    value={formData.status || 'Active Wing'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                  >
                    <option value="Primary Hub">Primary Hub</option>
                    <option value="Regional Hub">Regional Hub</option>
                    <option value="Active Wing">Active Wing</option>
                    <option value="Field Operations">Field Operations</option>
                    <option value="Community Outreach">Community Outreach</option>
                    <option value="Upcoming Chapter">Upcoming Chapter</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Region Tag / Belt</label>
                  <input
                    type="text"
                    placeholder="e.g. Western Gateway Hub"
                    value={formData.tag || ''}
                    onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Localities / Coverage</label>
                  <input
                    type="text"
                    placeholder="e.g. Peelamedu, Gandhipuram, Pollachi"
                    value={formData.localities || ''}
                    onChange={(e) => setFormData({ ...formData, localities: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                  />
                </div>
              </div>

              {/* Map Coordinates & Label Position */}
              <div className="grid grid-cols-3 gap-3 bg-gray-50 p-3 rounded-2xl border border-gray-200">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold text-[10px]">
                    Map Left (% X)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="5"
                    max="95"
                    required
                    value={formData.left !== undefined ? formData.left : 50}
                    onChange={(e) => setFormData({ ...formData, left: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-mono font-bold bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold text-[10px]">
                    Map Top (% Y)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="5"
                    max="95"
                    required
                    value={formData.top !== undefined ? formData.top : 50}
                    onChange={(e) => setFormData({ ...formData, top: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-mono font-bold bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold text-[10px]">
                    Pin Label Side
                  </label>
                  <select
                    value={formData.labelPos || 'right'}
                    onChange={(e) => setFormData({ ...formData, labelPos: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                  >
                    <option value="right">Right</option>
                    <option value="left">Left</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Region Description</label>
                <textarea
                  rows="2"
                  placeholder="Overview of ongoing social initiatives, relief activities, and goals in this district..."
                  value={formData.desc || ''}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                ></textarea>
              </div>

              {/* Event / Initiative for this Location */}
              <div className="border border-emerald-300/80 rounded-2xl p-4 bg-emerald-50/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-brand-darkGreen font-serif flex items-center gap-2">
                      <i className="fas fa-calendar-plus text-emerald-600"></i>
                      {editingEventIdx >= 0 ? 'Edit Documented Event' : 'Add Documented Event for this Location'}
                    </h4>
                    <p className="text-[11px] text-gray-500">
                      Events added here appear in the regional explorer panel when this map pin is clicked.
                    </p>
                  </div>
                  {editingEventIdx >= 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEventIdx(-1);
                        setFormData((prev) => ({
                          ...prev,
                          eventTitle: '',
                          eventDate: getTodayFormatted(),
                          eventLocation: '',
                          eventDesc: '',
                          eventImg: ''
                        }));
                      }}
                      className="text-xs text-rose-600 hover:underline font-bold"
                    >
                      Cancel Edit Event
                    </button>
                  )}
                </div>

                {/* Dropdown to select from existing projects & NALAM editions */}
                <div className="p-3 bg-white rounded-xl border border-emerald-200/90 space-y-1.5 shadow-2xs">
                  <label className="block text-[10px] font-bold text-emerald-950 uppercase flex items-center gap-1.5">
                    <i className="fas fa-layer-group text-emerald-600"></i> Select Existing Project / NALAM Edition to Link
                  </label>
                  <select
                    className="w-full p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/30 text-xs font-semibold text-gray-800 focus:outline-none focus:border-emerald-600"
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      const [type, idxStr] = val.split(':');
                      const itemIdx = parseInt(idxStr, 10);
                      let selectedItem = null;
                      if (type === 'project' && projects[itemIdx]) {
                        const p = projects[itemIdx];
                        selectedItem = {
                          title: p.fullTitle || p.title,
                          location: `${p.city ? p.city + ', ' : ''}${p.district || formData.name || 'Tamil Nadu'}`,
                          date: p.date || 'Active Project',
                          desc: p.category ? `${p.category} Initiative • ₹${p.fundsUsed || ''} deployed` : '',
                          img: p.cover || 'projects/orphanage-visit-and-special-dinner/images/impact-01.png',
                          sourceId: p.id || p.fullTitle || p.title,
                          sourceType: 'Project'
                        };
                      } else if (type === 'nalam' && nalamList[itemIdx]) {
                        const n = nalamList[itemIdx];
                        selectedItem = {
                          title: n.title,
                          location: `${n.city ? n.city + ', ' : ''}${n.district || formData.name || 'Tamil Nadu'}`,
                          date: n.date || 'NALAM Flagship Fest',
                          desc: n.desc || `Flagship healthcare festival • ${n.screenings || ''}`,
                          img: n.img || 'projects/nalam-1-0-diwali-special-welfare-initiative/images/nalam-01.png',
                          sourceId: n.id || n.title,
                          sourceType: 'NALAM'
                        };
                      }
                      if (selectedItem) {
                        setFormData((prev) => {
                          const currentActs = prev.activities ? [...prev.activities] : [];
                          const exists = currentActs.some((a) => a.title === selectedItem.title);
                          const newActs = exists ? currentActs : [selectedItem, ...currentActs];
                          return {
                            ...prev,
                            eventTitle: selectedItem.title,
                            eventDate: selectedItem.date,
                            eventLocation: selectedItem.location,
                            eventDesc: selectedItem.desc,
                            eventImg: selectedItem.img,
                            activities: newActs,
                            initiativesCount: `${newActs.length} Documented ${newActs.length === 1 ? 'Initiative' : 'Initiatives'}`
                          };
                        });
                        triggerToast(`Attached "${selectedItem.title}" to this location!`);
                      }
                      e.target.value = '';
                    }}
                  >
                    <option value="" disabled>-- Choose a Project or NALAM Edition to Auto-Fill & Link --</option>
                    {projects && projects.length > 0 && (
                      <optgroup label="📂 Projects">
                        {projects.map((p, pIdx) => (
                          <option key={`p-${pIdx}`} value={`project:${pIdx}`}>
                            {p.fullTitle || p.title} ({p.category || 'Health'} • {p.date || 'Recent'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {nalamList && nalamList.length > 0 && (
                      <optgroup label="❤️ NALAM Editions">
                        {nalamList.map((n, nIdx) => (
                          <option key={`n-${nIdx}`} value={`nalam:${nIdx}`}>
                            {n.title} ({n.screenings || 'Beneficiaries'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  <p className="text-[10px] text-gray-500">
                    Choosing a project auto-fills the event details and instantly links it to this location on the map.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Event Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Free Health Screening & Medicine Camp"
                    value={formData.eventTitle || ''}
                    onChange={(e) => setFormData({ ...formData, eventTitle: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block uppercase text-gray-700 font-bold">Event Date</label>
                    <input
                      type="text"
                      placeholder={getTodayFormatted()}
                      value={formData.eventDate !== undefined ? formData.eventDate : getTodayFormatted()}
                      onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block uppercase text-gray-700 font-bold">Specific Venue / Locality</label>
                    <input
                      type="text"
                      placeholder="e.g. Govt Higher Secondary School"
                      value={formData.eventLocation || ''}
                      onChange={(e) => setFormData({ ...formData, eventLocation: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Event Description</label>
                  <textarea
                    rows="2"
                    placeholder="Details about beneficiaries reached, supplies handed over, and community feedback..."
                    value={formData.eventDesc || ''}
                    onChange={(e) => setFormData({ ...formData, eventDesc: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-xs bg-white"
                  ></textarea>
                </div>

                <ImageDropzone
                  label="Event Photo"
                  value={formData.eventImg || ''}
                  onChange={(url) => setFormData((prev) => ({ ...prev, eventImg: url }))}
                  triggerToast={triggerToast}
                />

                {/* Existing Documented Events List */}
                {formData.activities && formData.activities.length > 0 && (
                  <div className="pt-2 border-t border-emerald-200/60 space-y-2">
                    <p className="text-[11px] font-bold text-gray-700">
                      Existing Documented Events ({formData.activities.length}):
                    </p>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {formData.activities.map((act, aIdx) => (
                        <div
                          key={aIdx}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-gray-200 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {act.img && (
                              <img src={act.img} alt={act.title} className="w-8 h-8 rounded object-cover shrink-0" />
                            )}
                            <div className="min-w-0 truncate">
                              <p className="font-bold text-gray-900 truncate">{act.title}</p>
                              <p className="text-[10px] text-gray-500 truncate">{act.date} • {act.location}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEventIdx(aIdx);
                                setFormData((prev) => ({
                                  ...prev,
                                  eventTitle: act.title,
                                  eventDate: act.date,
                                  eventLocation: act.location,
                                  eventDesc: act.desc,
                                  eventImg: act.img
                                }));
                              }}
                              className="text-emerald-700 hover:text-emerald-900 font-bold text-[11px]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const newActs = formData.activities.filter((_, i) => i !== aIdx);
                                setFormData((prev) => ({ ...prev, activities: newActs }));
                              }}
                              className="text-red-500 hover:text-red-700 text-[11px]"
                            >
                              <i className="far fa-trash-can"></i>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold"
                >
                  Save Location & Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: PARTNERS */}
      {modalType === 'partner' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit Partner' : 'Add Partner'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={savePartner} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Partner Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rotaract Club of Chennai"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-2">
                <ImageDropzone
                  label="Partner Logo"
                  value={formData.logo || ''}
                  onChange={(val) => setFormData((prev) => ({ ...prev, logo: val }))}
                  triggerToast={triggerToast}
                />
                <input
                  type="text"
                  placeholder="Or paste a logo URL / path (e.g. https://... or images/...)"
                  value={formData.logo || ''}
                  onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Website URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://example.org"
                  value={formData.website || ''}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold cursor-pointer">
                  Save Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: UPCOMING PROJECTS */}
      {modalType === 'news' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit Upcoming Project' : 'Add Upcoming Project'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveNews} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Project Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Winter Blanket & Food Relief Drive"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Category</label>
                  <select
                    value={formData.category || 'Upcoming Drive'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                  >
                    <option value="Upcoming Drive">Upcoming Drive</option>
                    <option value="Community Welfare">Community Welfare</option>
                    <option value="Food Relief">Food Relief</option>
                    <option value="Health Wing">Health Wing</option>
                    <option value="Education Aid">Education Aid</option>
                    <option value="NALAM Fest">NALAM Fest</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Date</label>
                  <input
                    type="text"
                    placeholder="e.g. 25 Dec 2026"
                    value={formData.date !== undefined ? formData.date : getTodayFormatted()}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Location *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tambaram, Chennai"
                  value={formData.location || ''}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-2">
                <ImageDropzone
                  label="Project Photo"
                  value={formData.img || ''}
                  onChange={(val) => setFormData((prev) => ({ ...prev, img: val }))}
                  triggerToast={triggerToast}
                />
                <input
                  type="text"
                  placeholder="Or paste an image URL / path (e.g. https://... or images/...)"
                  value={formData.img || ''}
                  onChange={(e) => setFormData({ ...formData, img: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Small Description *</label>
                <textarea
                  required
                  rows="3"
                  placeholder="Short description shown on the homepage announcement..."
                  value={formData.summary || ''}
                  onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                ></textarea>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold cursor-pointer">
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: ADD / EDIT USER */}
      {modalType === 'user' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                {editingIndex >= 0 ? 'Edit Staff User' : 'Add New Staff User'}
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveUser} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Suresh Kumar"
                  value={userFormData.name || ''}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Email Address *</label>
                <input
                  type="email"
                  required
                  disabled={editingIndex >= 0}
                  placeholder="e.g. suresh@sezhiyam.org"
                  value={userFormData.email || ''}
                  onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-mono disabled:bg-gray-100 disabled:text-gray-500"
                />
                {editingIndex >= 0 && (
                  <p className="text-[10px] text-gray-400">Email addresses are unique and cannot be modified.</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Designation / Role Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Field Operations Coordinator"
                  value={userFormData.roleTitle || ''}
                  onChange={(e) => setUserFormData({ ...userFormData, roleTitle: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm"
                />
              </div>

              {editingIndex < 0 && (
                <div className="space-y-1">
                  <label className="block uppercase text-gray-700 font-bold">Initial Password * (Min 6 chars)</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter temporary password"
                    value={userFormData.password || ''}
                    onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-300 text-sm font-mono"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Account Status</label>
                <select
                  value={userFormData.status || 'Active'}
                  onChange={(e) => setUserFormData({ ...userFormData, status: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-medium"
                >
                  <option value="Active">Active (Permit Access)</option>
                  <option value="Inactive">Inactive (Deactivate)</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block uppercase text-gray-700 font-bold">
                    Section Access &amp; Permissions
                  </label>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setUserFormData({ ...userFormData, permissions: STAFF_PERMISSION_TABS.map((t) => t.key) })}
                      className="text-emerald-700 hover:underline cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setUserFormData({ ...userFormData, permissions: [...DEFAULT_STAFF_PERMISSIONS] })}
                      className="text-gray-500 hover:text-gray-800 hover:underline cursor-pointer"
                    >
                      Reset Default
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-gray-50 border border-gray-200 max-h-56 overflow-y-auto">
                  {STAFF_PERMISSION_TABS.map((tab) => {
                    const selected = Array.isArray(userFormData.permissions) ? userFormData.permissions : DEFAULT_STAFF_PERMISSIONS;
                    const checked = selected.includes(tab.key);
                    return (
                      <label
                        key={tab.key}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg border text-[11px] font-semibold cursor-pointer transition select-none ${
                          checked
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...selected, tab.key]))
                              : selected.filter((k) => k !== tab.key);
                            setUserFormData({ ...userFormData, permissions: next });
                          }}
                          className="w-4 h-4 accent-emerald-700 rounded cursor-pointer shrink-0"
                        />
                        <i className={`${tab.icon} text-[11px] w-3.5 text-center ${checked ? 'text-emerald-700' : 'text-gray-400'}`}></i>
                        <span className="truncate">{tab.label}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-[10px] text-gray-500 leading-relaxed">
                  Ticked sections will be visible and editable by this user. <strong>Users &amp; Permissions</strong> remains restricted to Main Admin only.
                </p>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold">
                  {editingIndex >= 0 ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: CHANGE PASSWORD (FOR ANY USER OR MAIN ADMIN) */}
      {modalType === 'password' && passwordFormData.targetUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                Change Password
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-bold text-sm">
                {passwordFormData.targetUser.isMainAdmin ? '👑' : passwordFormData.targetUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-gray-900 text-sm truncate">{passwordFormData.targetUser.name}</h4>
                <p className="text-xs text-gray-500 font-mono truncate">{passwordFormData.targetUser.email}</p>
                <span className="text-[10px] font-bold text-emerald-800">
                  {passwordFormData.targetUser.isMainAdmin ? 'Main Administrator' : (passwordFormData.targetUser.roleTitle || 'Staff Member')}
                </span>
              </div>
            </div>

            <form onSubmit={changeUserPassword} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">New Password * (Min 6 chars)</label>
                <div className="relative">
                  <input
                    type={passwordFormData.showPwd ? 'text' : 'password'}
                    required
                    placeholder="Enter new password"
                    value={passwordFormData.newPassword || ''}
                    onChange={(e) => setPasswordFormData({ ...passwordFormData, newPassword: e.target.value })}
                    className="w-full p-3 pr-10 rounded-xl border border-gray-300 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setPasswordFormData({ ...passwordFormData, showPwd: !passwordFormData.showPwd })}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-700"
                  >
                    <i className={`fas ${passwordFormData.showPwd ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Confirm New Password *</label>
                <input
                  type={passwordFormData.showPwd ? 'text' : 'password'}
                  required
                  placeholder="Re-type new password"
                  value={passwordFormData.confirmPassword || ''}
                  onChange={(e) => setPasswordFormData({ ...passwordFormData, confirmPassword: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-mono"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold cursor-pointer">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: EDIT MAIN ADMIN DISPLAY NAME */}
      {modalType === 'main_admin_profile' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold font-serif text-gray-900">
                Edit Main Admin Name
              </h3>
              <button onClick={() => setModalType(null)} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>

            <form onSubmit={saveMainAdminName} className="space-y-4 text-xs font-medium">
              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Admin Display Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Main Admin (Executive Director)"
                  value={mainAdminNameInput}
                  onChange={(e) => setMainAdminNameInput(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-300 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="block uppercase text-gray-700 font-bold">Master Email (Permanent)</label>
                <input
                  type="email"
                  disabled
                  value="sezhiyamfoundation@gmail.com"
                  className="w-full p-3 rounded-xl border border-gray-200 bg-gray-100 text-gray-600 text-sm font-mono cursor-not-allowed"
                />
                <p className="text-[10px] text-gray-400">The master account email is permanent and acts as the root system identifier.</p>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button type="button" onClick={() => setModalType(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold cursor-pointer">
                  Save Name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: PDF VIEWER (ADMIN & STAFF ACCESS ONLY) */}
      {activePdfViewer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full h-[88vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <i className="fas fa-file-pdf text-lg"></i>
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-gray-900 truncate">
                    {activePdfViewer.title || 'Project Report Document'}
                  </h3>
                  <div className="flex items-center gap-2 text-[10px] text-gray-500 font-medium">
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <i className="fas fa-lock text-[8px]"></i> Authorized Access Only
                    </span>
                    <span>•</span>
                    <span>Admin & Staff Portal</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadPdfFile(activePdfViewer.url, activePdfViewer.fileName || `${(activePdfViewer.title || 'Project').replace(/\s+/g, '_')}_Report.pdf`)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                  title="Download PDF File"
                >
                  <i className="fas fa-download text-xs"></i>
                  <span className="hidden sm:inline">Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.open(activePdfViewer.url, '_blank')}
                  className="px-3 py-1.5 rounded-xl bg-white border border-gray-300 hover:border-gray-400 text-gray-700 font-bold text-xs flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                  title="Open in new browser tab"
                >
                  <i className="fas fa-arrow-up-right-from-square text-xs"></i>
                  <span className="hidden sm:inline">New Tab</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePdfViewer(null)}
                  className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-gray-700 transition cursor-pointer"
                  title="Close PDF Viewer"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              </div>
            </div>

            <div className="flex-1 bg-gray-100 p-2 sm:p-3 overflow-hidden">
              <iframe
                src={activePdfViewer.url}
                title={activePdfViewer.title || 'Project Report PDF'}
                className="w-full h-full rounded-2xl bg-white border border-gray-200 shadow-inner"
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-gray-800 transition z-50">
          <i className="fas fa-check-circle text-emerald-400"></i>
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}


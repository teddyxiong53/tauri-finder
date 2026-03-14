import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { readDir, stat } from "@tauri-apps/plugin-fs";
import "./App.css";

interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modified: number;
}

const sidebarItems = [
  { id: "airdrop", name: "AirDrop", icon: "📡", path: "" },
  { id: "recents", name: "最近项目", icon: "🕐", path: "" },
  { id: "applications", name: "应用程序", icon: "📱", path: "/Applications" },
  { id: "desktop", name: "桌面", icon: "🖥️", path: "/Users/teddy/Desktop" },
  { id: "documents", name: "文稿", icon: "📄", path: "/Users/teddy/Documents" },
  { id: "downloads", name: "下载", icon: "⬇️", path: "/Users/teddy/Downloads" },
  { id: "movies", name: "影片", icon: "🎬", path: "/Users/teddy/Movies" },
  { id: "music", name: "音乐", icon: "🎵", path: "/Users/teddy/Music" },
  { id: "pictures", name: "图片", icon: "🖼️", path: "/Users/teddy/Pictures" },
];

function getFileIcon(item: FileItem): string {
  if (item.isDirectory) return "📁";
  
  const ext = item.name.split(".").pop()?.toLowerCase() || "";
  const iconMap: Record<string, string> = {
    txt: "📝",
    md: "📝",
    pdf: "📕",
    doc: "📘",
    docx: "📘",
    xls: "📗",
    xlsx: "📗",
    ppt: "📙",
    pptx: "📙",
    jpg: "🖼️",
    jpeg: "🖼️",
    png: "🖼️",
    gif: "🖼️",
    svg: "🖼️",
    mp3: "🎵",
    wav: "🎵",
    mp4: "🎬",
    mov: "🎬",
    zip: "📦",
    rar: "📦",
    "7z": "📦",
    js: "📜",
    ts: "📜",
    jsx: "⚛️",
    tsx: "⚛️",
    json: "📋",
    html: "🌐",
    css: "🎨",
    py: "🐍",
    rs: "🦀",
    go: "🐹",
    java: "☕",
    swift: "🍎",
    m: "🍎",
    app: "📱",
    exe: "💻",
    dmg: "💿",
    iso: "💿",
  };
  
  return iconMap[ext] || "📄";
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 字节";
  const k = 1024;
  const sizes = ["字节", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  
  if (diff < oneDay) {
    return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  } else if (diff < oneDay * 365) {
    return date.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
  } else {
    return date.toLocaleDateString("zh-CN", { year: "numeric", month: "numeric", day: "numeric" });
  }
}

function App() {
  const [currentPath, setCurrentPath] = useState("/Users/teddy");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"icon" | "list">("list");

  const loadDirectory = useCallback(async (path: string) => {
    setLoading(true);
    try {
      const entries = await readDir(path);
      const fileList: FileItem[] = [];
      
      for (const entry of entries) {
        try {
          const fullPath = path === "/" ? `/${entry.name}` : `${path}/${entry.name}`;
          const fileStat = await stat(fullPath);
          fileList.push({
            name: entry.name,
            path: fullPath,
            isDirectory: entry.isDirectory,
            size: fileStat.size,
            modified: fileStat.mtime ? Math.floor(fileStat.mtime.getTime() / 1000) : 0,
          });
        } catch {
          fileList.push({
            name: entry.name,
            path: path === "/" ? `/${entry.name}` : `${path}/${entry.name}`,
            isDirectory: entry.isDirectory,
            size: 0,
            modified: 0,
          });
        }
      }
      
      fileList.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
      
      setFiles(fileList);
      setCurrentPath(path);
      setSelectedFile(null);
    } catch (error) {
      console.error("Failed to load directory:", error);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory(currentPath);
  }, [currentPath, loadDirectory]);

  const handleFileClick = async (file: FileItem) => {
    setSelectedFile(file.name);
    if (file.isDirectory) {
      loadDirectory(file.path);
    }
  };

  const handlePathClick = (path: string) => {
    loadDirectory(path);
  };

  const handleSidebarClick = (path: string) => {
    if (path) {
      loadDirectory(path);
    }
  };

  const getPathSegments = () => {
    const parts = currentPath.split("/").filter(Boolean);
    const segments = [];
    let buildPath = "";
    
    for (const part of parts) {
      buildPath += "/" + part;
      segments.push({ name: part, path: buildPath });
    }
    
    return segments;
  };

  const totalItems = files.length;
  const folders = files.filter(f => f.isDirectory).length;
  const files_count = totalItems - folders;

  return (
    <div className="app">
      <div className="toolbar">
        <button className={viewMode === "icon" ? "active" : ""} onClick={() => setViewMode("icon")}>
          ▢
        </button>
        <button className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")}>
          ☰
        </button>
        <div className="toolbar-path">
          {getPathSegments().map((segment, index) => (
            <span key={segment.path}>
              {index > 0 && <span className="path-separator">›</span>}
              <span className="path-item" onClick={() => handlePathClick(segment.path)}>
                {segment.name}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="main-container">
        <div className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-header">收藏夹</div>
            {sidebarItems.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="sidebar-item"
                onClick={() => handleSidebarClick(item.path)}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span>{item.name}</span>
              </div>
            ))}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-header">位置</div>
            {sidebarItems.slice(3).map((item) => (
              <div
                key={item.id}
                className="sidebar-item"
                onClick={() => handleSidebarClick(item.path)}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="content-area">
          <div className="content-header">
            <div className="content-header-name">名称</div>
            <div className="content-header-size">大小</div>
            <div className="content-header-date">修改时间</div>
          </div>
          
          {loading ? (
            <div className="loading">加载中...</div>
          ) : files.length === 0 ? (
            <div className="empty-folder">
              <div className="empty-folder-icon">📂</div>
              <div>此文件夹为空</div>
            </div>
          ) : (
            <div className="file-list">
              {files.map((file) => (
                <div
                  key={file.path}
                  className={`file-item ${selectedFile === file.name ? "selected" : ""}`}
                  onClick={() => handleFileClick(file)}
                >
                  <span className="file-icon">{getFileIcon(file)}</span>
                  <div className="file-info">
                    <span className="file-name">{file.name}</span>
                  </div>
                  <span className="file-size">
                    {file.isDirectory ? "--" : formatFileSize(file.size)}
                  </span>
                  <span className="file-date">
                    {file.modified > 0 ? formatDate(file.modified) : "--"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="status-bar">
        <div className="status-bar-left">
          {totalItems} 个项目，{folders} 个文件夹，{files_count} 个文件
        </div>
        <div className="status-bar-right">
          <span>大小: {formatFileSize(files.reduce((acc, f) => acc + f.size, 0))}</span>
        </div>
      </div>
    </div>
  );
}

export default App;

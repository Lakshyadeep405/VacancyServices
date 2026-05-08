"use client";

import React, { useRef, useState, useEffect } from "react";
import { saveResumeToDB, getResumeFromDB } from "@/lib/indexeddb";

interface ResumeUploadProps {
  onUpload: (file: File, isCached?: boolean) => void;
  isUploading?: boolean;
}

export default function ResumeUpload({ onUpload, isUploading = false }: ResumeUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getResumeFromDB().then((savedFile) => {
      if (savedFile) {
        setFile(savedFile);
        onUpload(savedFile, true);
      }
    });
  }, [onUpload]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (newFile: File) => {
    if (newFile.type !== "application/pdf") {
      alert("Please upload a PDF file.");
      return;
    }
    if (newFile.size > 5 * 1024 * 1024) {
      alert("File size must be under 5MB.");
      return;
    }
    setFile(newFile);
    saveResumeToDB(newFile);
    onUpload(newFile, false);
  };

  return (
    <div
      className={`relative w-full p-8 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-colors text-center cursor-pointer ${
        dragActive 
          ? "border-electric bg-electric/5" 
          : file 
            ? "border-green-500 bg-green-50" 
            : "border-slate-300 hover:border-slate-400 bg-white"
      }`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleChange}
      />

      {isUploading ? (
        <div className="flex flex-col items-center justify-center space-y-3">
          <svg className="animate-spin h-8 w-8 text-electric" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-slate-600 font-medium">Extracting skills from your resume...</span>
        </div>
      ) : file ? (
        <div className="flex flex-col items-center">
          <svg className="w-10 h-10 text-green-500 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-green-700 font-bold mb-1">{file.name}</span>
          <span className="text-green-600/80 text-sm">Click to replace file</span>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <p className="text-navy font-bold text-lg mb-1">Click to upload or drag & drop</p>
          <p className="text-slate-500 text-sm">PDF only (Max 5MB)</p>
        </div>
      )}
    </div>
  );
}

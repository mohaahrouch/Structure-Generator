

import React, { useRef, useState, useEffect } from 'react';
import './App.css';


export default function DesignToHTML() {
const imgRef = useRef(null);
const containerRef = useRef(null);
const [imageSrc, setImageSrc] = useState(null);
const [isDrawing, setIsDrawing] = useState(false);
const [start, setStart] = useState({ x: 0, y: 0 });
const [previewRect, setPreviewRect] = useState(null); // {x,y,w,h} in px
const [boxes, setBoxes] = useState([]);
const [selectedId, setSelectedId] = useState(null);
const [tag, setTag] = useState('div');
const [text, setText] = useState('');


// helpers
const pxToPercent = (x, y, w, h) => {
const img = imgRef.current;
if (!img) return { left: 0, top: 0, width: 0, height: 0 };
const { width: iw, height: ih } = img.getBoundingClientRect();
return {
left: (x / iw) * 100,
top: (y / ih) * 100,
width: (w / iw) * 100,
height: (h / ih) * 100,
};
};


const percentToStyle = (p) => {
return {
left: p.left + '%',
top: p.top + '%',
width: p.width + '%',
height: p.height + '%',
};
};


const handleFile = (e) => {
const f = e.target.files && e.target.files[0];
if (!f) return;
setImageSrc(URL.createObjectURL(f));
setBoxes([]);
setSelectedId(null);
};


const onMouseDown = (e) => {
if (!imgRef.current) return;
if (e.button !== 0) return;
const rect = imgRef.current.getBoundingClientRect();
const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
}}
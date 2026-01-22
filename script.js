// Initialize Fabric.js canvas
const canvas = new fabric.Canvas('editorCanvas', {
  preserveObjectStacking: true,
  backgroundColor: '#ffffff',
});
canvas.setHeight(window.innerHeight - 120);
canvas.setWidth(window.innerWidth - 20);

let state = [];
let mods = 0;

// Responsive canvas on window resize
window.addEventListener('resize', () => {
  canvas.setHeight(window.innerHeight - 120);
  canvas.setWidth(window.innerWidth - 20);
  canvas.renderAll();
});

// TOOL: Upload Image
document.getElementById('upload').addEventListener('change', function (e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (f) {
    fabric.Image.fromURL(f.target.result, function (img) {
      img.set({ left: 100, top: 100, scaleX: 0.5, scaleY: 0.5 });
      canvas.add(img).setActiveObject(img);
      saveState();
    });
  };
  reader.readAsDataURL(file);
});

// TOOL: Add Text
document.getElementById('addText').addEventListener('click', () => {
  const text = new fabric.Textbox('New Text', {
    left: 150,
    top: 150,
    fontSize: parseInt(document.getElementById('fontSize').value),
    fill: document.getElementById('textColor').value,
    fontFamily: document.getElementById('fontFamily').value,
  });
  canvas.add(text).setActiveObject(text);
  saveState();
});

// TEXT EDITING
function updateTextStyle() {
  const obj = canvas.getActiveObject();
  if (obj && obj.type === 'textbox') {
    obj.set({
      fontFamily: document.getElementById('fontFamily').value,
      fontSize: parseInt(document.getElementById('fontSize').value),
      fill: document.getElementById('textColor').value,
      textAlign: document.getElementById('textAlign').value,
    });
    canvas.requestRenderAll();
    saveState();
  }
}
document.getElementById('fontFamily').addEventListener('change', updateTextStyle);
document.getElementById('fontSize').addEventListener('change', updateTextStyle);
document.getElementById('textColor').addEventListener('change', updateTextStyle);
document.getElementById('textAlign').addEventListener('change', updateTextStyle);

document.getElementById('bold').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj && obj.type === 'textbox') {
    obj.set('fontWeight', obj.fontWeight === 'bold' ? 'normal' : 'bold');
    canvas.requestRenderAll();
    saveState();
  }
});

document.getElementById('italic').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj && obj.type === 'textbox') {
    obj.set('fontStyle', obj.fontStyle === 'italic' ? 'normal' : 'italic');
    canvas.requestRenderAll();
    saveState();
  }
});

document.getElementById('underline').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj && obj.type === 'textbox') {
    obj.set('underline', !obj.underline);
    canvas.requestRenderAll();
    saveState();
  }
});

// BACKGROUND COLOR
document.getElementById('bgColor').addEventListener('change', (e) => {
  canvas.setBackgroundColor(e.target.value, canvas.renderAll.bind(canvas));
  saveState();
});

// FLIP AND ROTATE
document.getElementById('flipX').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj) {
    obj.toggle('flipX');
    canvas.requestRenderAll();
    saveState();
  }
});
document.getElementById('flipY').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj) {
    obj.toggle('flipY');
    canvas.requestRenderAll();
    saveState();
  }
});
document.getElementById('rotateLeft').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj) {
    obj.rotate(obj.angle - 15);
    canvas.requestRenderAll();
    saveState();
  }
});
document.getElementById('rotateRight').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj) {
    obj.rotate(obj.angle + 15);
    canvas.requestRenderAll();
    saveState();
  }
});

// SAVE / LOAD PROJECT JSON
document.getElementById('saveJSON').addEventListener('click', () => {
  const json = canvas.toJSON();
  const blob = new Blob([JSON.stringify(json)], { type: "application/json" });
  const link = document.createElement('a');
  link.download = "project.json";
  link.href = URL.createObjectURL(blob);
  link.click();
});

document.getElementById('loadJSON').addEventListener('click', () => {
  document.getElementById('loadJSONFile').click();
});
document.getElementById('loadJSONFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (f) {
    canvas.loadFromJSON(f.target.result, () => {
      canvas.renderAll();
      saveState();
    });
  };
  reader.readAsText(file);
});

// EXPORT PNG/JPEG
document.getElementById('exportPNG').addEventListener('click', () => {
  const dataURL = canvas.toDataURL({ format: 'png', quality: 1 });
  downloadURI(dataURL, 'image.png');
});
document.getElementById('exportJPEG').addEventListener('click', () => {
  const dataURL = canvas.toDataURL({ format: 'jpeg', quality: 0.9 });
  downloadURI(dataURL, 'image.jpeg');
});

function downloadURI(uri, name) {
  const link = document.createElement('a');
  link.download = name;
  link.href = uri;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// UNDO/REDO
function saveState() {
  mods += 1;
  state.push(JSON.stringify(canvas.toJSON()));
}
document.getElementById('undo').addEventListener('click', () => {
  if (mods < 2) return;
  canvas.loadFromJSON(state[state.length - 2], () => {
    canvas.renderAll();
    state.pop();
    mods -= 1;
  });
});
// REMOVE SELECTED OBJECT
document.getElementById('remove').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (obj) {
    canvas.remove(obj);
    canvas.requestRenderAll();
    saveState();
  }
});


// Optional: Delete key on keyboard
document.addEventListener('keydown', (e) => {
  if (e.key === 'Delete' || e.key === 'Backspace') {
    const obj = canvas.getActiveObject();
    if (obj) {
      canvas.remove(obj);
      canvas.requestRenderAll();
      saveState();
    }
  }
});

// Crop
let cropRect = null;
let cropping = false;
let cropTarget = null;

document.getElementById('crop').addEventListener('click', () => {
  const obj = canvas.getActiveObject();
  if (!obj || obj.type !== 'image') {
    alert('Please select an image to crop.');
    return;
  }

  cropping = true;
  cropTarget = obj;
  canvas.selection = false;

  // Create resizable crop rectangle overlay
  cropRect = new fabric.Rect({
    left: obj.left + 20,
    top: obj.top + 20,
    width: obj.width * obj.scaleX - 40,
    height: obj.height * obj.scaleY - 40,
    fill: 'rgba(0,0,0,0.3)',
    stroke: '#fff',
    strokeWidth: 1,
    cornerColor: 'white',
    transparentCorners: false,
    hasRotatingPoint: false,
    lockRotation: true,
    selectable: true,
  });

  // Constrain movement and scaling within image bounds
  cropRect.on('moving', function () {
    if (!cropTarget) return;
    const img = cropTarget;
    const leftLimit = img.left;
    const topLimit = img.top;
    const rightLimit = img.left + img.width * img.scaleX - cropRect.width;
    const bottomLimit = img.top + img.height * img.scaleY - cropRect.height;

    cropRect.left = Math.min(Math.max(cropRect.left, leftLimit), rightLimit);
    cropRect.top = Math.min(Math.max(cropRect.top, topLimit), bottomLimit);
  });

  cropRect.on('scaling', function () {
    if (!cropTarget) return;
    const img = cropTarget;
    let width = cropRect.width * cropRect.scaleX;
    let height = cropRect.height * cropRect.scaleY;

    // Constrain size
    const maxWidth = img.width * img.scaleX - (cropRect.left - img.left);
    const maxHeight = img.height * img.scaleY - (cropRect.top - img.top);

    if (width > maxWidth) cropRect.scaleX = maxWidth / cropRect.width;
    if (height > maxHeight) cropRect.scaleY = maxHeight / cropRect.height;
  });

  canvas.add(cropRect).setActiveObject(cropRect);
  cropRect.bringToFront();

  document.getElementById('applyCrop').style.display = 'inline-block';
  document.getElementById('cancelCrop').style.display = 'inline-block';
  document.getElementById('crop').style.display = 'none';
});

// Cancel cropping
document.getElementById('cancelCrop').addEventListener('click', () => {
  if (cropRect) canvas.remove(cropRect);
  cropRect = null;
  cropTarget = null;
  cropping = false;
  canvas.selection = true;
  document.getElementById('applyCrop').style.display = 'none';
  document.getElementById('cancelCrop').style.display = 'none';
  document.getElementById('crop').style.display = 'inline-block';
});

// Apply crop
document.getElementById('applyCrop').addEventListener('click', () => {
  if (!cropRect || !cropTarget) return;

  const obj = cropTarget;
  const scaleX = obj.scaleX;
  const scaleY = obj.scaleY;

  // Calculate crop box relative to image
  const left = (cropRect.left - obj.left) / scaleX;
  const top = (cropRect.top - obj.top) / scaleY;
  const width = cropRect.width * cropRect.scaleX / scaleX;
  const height = cropRect.height * cropRect.scaleY / scaleY;

  obj.set({
    cropX: left,
    cropY: top,
    width: width,
    height: height,
    scaleX: 1,
    scaleY: 1,
  });

  canvas.remove(cropRect);
  cropRect = null;
  cropTarget = null;
  cropping = false;
  canvas.selection = true;
  canvas.setActiveObject(obj);
  canvas.renderAll();
  saveState();

  document.getElementById('applyCrop').style.display = 'none';
  document.getElementById('cancelCrop').style.display = 'none';
  document.getElementById('crop').style.display = 'inline-block';
});


// Keyboard shortcuts (Ctrl+Z = Undo, Ctrl+Y = Redo)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'z') { document.getElementById('undo').click(); }
  if (e.ctrlKey && e.key === 'y') { document.getElementById('redo').click(); }
});

// Save initial empty state
saveState();

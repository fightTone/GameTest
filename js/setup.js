// Animation setup flow for uploaded ZIP files
export async function showAnimationSetup(zipFile, onComplete) {
    const modal = document.getElementById('anim-setup');
    const selIdle = document.getElementById('sel-idle');
    const selWalk = document.getElementById('sel-walk');
    const keybindGrid = document.getElementById('keybind-grid');
    const keybindSection = document.getElementById('keybind-section');
    const enterBtn = document.getElementById('setup-enter-btn');

    // Unzip and find GLB + extract animation names
    const { glbUrl, animations } = await unzipAndExtractAnimations(zipFile);

    // Populate dropdowns
    selIdle.innerHTML = animations.map(a => `<option value="${a}">${a}</option>`).join('');
    selWalk.innerHTML = animations.map(a => `<option value="${a}">${a}</option>`).join('');

    // Auto-select smart defaults
    const idleIdx = animations.findIndex(a => a.toLowerCase().includes('idle'));
    const walkIdx = animations.findIndex(a => a.toLowerCase().includes('walk') || a.toLowerCase().includes('casual'));
    if (idleIdx >= 0) selIdle.selectedIndex = idleIdx;
    if (walkIdx >= 0) selWalk.selectedIndex = walkIdx;

    // Show keybind section if there are extra animations
    const keybinds = {};
    function updateKeybinds() {
        const idle = selIdle.value;
        const walk = selWalk.value;
        const extras = animations.filter(a => a !== idle && a !== walk);
        if (extras.length === 0) {
            keybindSection.style.display = 'none';
            return;
        }
        keybindSection.style.display = 'block';
        keybindGrid.innerHTML = extras.map(anim => `
            <div class="keybind-row">
                <div class="anim-name">${anim}</div>
                <div class="key-btn" data-anim="${anim}">${keybinds[anim] || 'Click'}</div>
            </div>
        `).join('');

        // Attach listeners
        keybindGrid.querySelectorAll('.key-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const anim = btn.dataset.anim;
                btn.textContent = 'Press key...';
                btn.classList.add('listening');
                const handler = (e) => {
                    e.preventDefault();
                    keybinds[anim] = e.key.toUpperCase();
                    btn.textContent = e.key.toUpperCase();
                    btn.classList.remove('listening');
                    document.removeEventListener('keydown', handler);
                };
                document.addEventListener('keydown', handler);
            });
        });
    }

    selIdle.addEventListener('change', updateKeybinds);
    selWalk.addEventListener('change', updateKeybinds);
    updateKeybinds();

    modal.style.display = 'flex';

    enterBtn.onclick = () => {
        modal.style.display = 'none';
        onComplete({
            glbUrl,
            idle: selIdle.value,
            walk: selWalk.value,
            keybinds,
        });
    };
}

async function unzipAndExtractAnimations(file) {
    // Use JSZip to unzip in browser
    const JSZip = window.JSZip;
    if (!JSZip) throw new Error('JSZip not loaded');

    const zip = await JSZip.loadAsync(file);
    let glbFile = null;

    // Find the GLB with "Merged_Animations" or largest GLB
    for (const [name, entry] of Object.entries(zip.files)) {
        if (name.endsWith('.glb') && !entry.dir) {
            if (name.includes('Merged') || name.includes('Animation')) {
                glbFile = entry;
                break;
            }
            if (!glbFile) glbFile = entry;
        }
    }

    if (!glbFile) throw new Error('No GLB found in ZIP');

    const glbBlob = await glbFile.async('blob');
    const glbUrl = URL.createObjectURL(glbBlob);

    // Parse GLB to extract animation names
    const buf = await glbBlob.arrayBuffer();
    const view = new DataView(buf);
    const jsonLen = view.getUint32(12, true);
    const jsonStr = new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen));
    const json = JSON.parse(jsonStr);
    const animations = (json.animations || []).map(a => a.name);

    return { glbUrl, animations };
}

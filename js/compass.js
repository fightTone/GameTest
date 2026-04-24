const canvas = document.getElementById('compass');
const ctx    = canvas.getContext('2d');
const CX = 40, CY = 40, R = 36;

const DIRS = [
    { label: 'N', angle: 0,             color: '#ff4466' },
    { label: 'E', angle: Math.PI / 2,   color: '#44ff88' },
    { label: 'S', angle: Math.PI,       color: '#44aaff' },
    { label: 'W', angle: -Math.PI / 2,  color: '#ffaa22' },
];

export function drawCompass(yaw) {
    ctx.clearRect(0, 0, 80, 80);

    // Background circle
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fill();
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(-yaw);

    // Cardinal labels
    DIRS.forEach(({ label, angle, color }) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, -(R - 10));
        ctx.restore();
    });

    // North needle
    ctx.beginPath();
    ctx.moveTo(0, -(R - 18));
    ctx.lineTo(5, 5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fillStyle = '#ff4466';
    ctx.fill();

    ctx.restore();
}

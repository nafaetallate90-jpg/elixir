export default function DownloadPage() {
  return (
    <html>
      <body style={{
        background: '#0A0A0A',
        color: '#F5F0E8',
        fontFamily: 'Tajawal, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '20px',
        textAlign: 'center',
        direction: 'rtl'
      }}>
        <div style={{
          border: '1px solid #C9A96E30',
          borderRadius: '16px',
          padding: '40px',
          maxWidth: '500px',
          width: '100%',
          background: '#111'
        }}>
          <h1 style={{color: '#C9A96E', fontSize: '24px', marginBottom: '16px'}}>
            ⬇️ تحميل المشروع
          </h1>
          <p style={{color: '#8A8A8A', fontSize: '14px', marginBottom: '24px'}}>
            ملف elixir-project.zip (1.3 MB) — الموقع كامل جاهز للنشر
          </p>
          
          <a href="/elixir-project.zip" download="elixir-project.zip"
            style={{
              display: 'inline-block',
              background: '#C9A96E',
              color: '#0A0A0A',
              padding: '14px 40px',
              borderRadius: '50px',
              fontSize: '16px',
              fontWeight: 'bold',
              textDecoration: 'none',
              cursor: 'pointer'
            }}>
            📥 اضغط هنا للتحميل
          </a>
          
          <div style={{marginTop: '24px', borderTop: '1px solid #2A2A2A', paddingTop: '16px'}}>
            <h3 style={{color: '#C9A96E', fontSize: '14px', marginBottom: '10px'}}>بعد التحميل:</h3>
            <ol style={{color: '#8A8A8A', fontSize: '12px', textAlign: 'right', lineHeight: '2'}}>
              <li>فك الضغط على الملف</li>
              <li>ادخل vercel.com وصاوب حساب</li>
              <li>ارفع المجلد على Vercel</li>
              <li>ف Settings → Domains زيد elixiraw.com</li>
            </ol>
          </div>
        </div>
      </body>
    </html>
  );
}

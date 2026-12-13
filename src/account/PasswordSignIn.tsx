import { demoRequest } from '../demo';
import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Database, Eye, EyeOff, LogIn } from 'lucide-react';
import { EmailSignIn } from './EmailSignIn';
import { signInPath } from './LearningSession';
import { MIN_PASSWORD_LENGTH } from './learningTypes';

const errors: Record<string, string> = {
  unverified:'กรุณากดลิงก์ยืนยันในอีเมลก่อนเข้าสู่ระบบ หากไม่พบให้ตรวจโฟลเดอร์สแปม หรือกดส่งอีกครั้ง',
  not_configured:'ผู้ดูแลยังไม่ได้ตั้งค่า Firebase Authentication ใน Vercel',
  unavailable:'บริการบัญชีไม่พร้อมใช้งาน กรุณาลองอีกครั้งหรือติดต่อผู้ดูแล',
  verified_email_required: 'กรุณายืนยันตัวตนผ่านลิงก์ในอีเมลอีกครั้ง',
  no_password_account: 'ไม่พบบัญชีที่สมัครด้วยรหัสผ่านสำหรับอีเมลนี้ กรุณาใช้วิธีเข้าสู่ระบบเดิม',
  invalid_credentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  invalid_email: 'กรุณาตรวจสอบอีเมลอีกครั้ง',
  invalid_name: 'กรอกชื่อและนามสกุลสำหรับบัญชีผู้เรียน',
  password_length: `ใช้รหัสผ่านระหว่าง ${MIN_PASSWORD_LENGTH} ถึง 128 ตัวอักษร`,
  password_common: 'รหัสผ่านนี้เดาง่าย กรุณาเลือกใหม่',
  registration_unavailable: 'สมัครด้วยอีเมลนี้ไม่ได้ หากมีบัญชีอยู่แล้ว ให้เข้าสู่ระบบ',
  password_try_later: 'ลองหลายครั้งเกินไป กรุณารอ 10 นาทีแล้วลองใหม่',
  verified_instructor_required: 'กรุณาเข้าผ่าน ChatGPT ด้วยบัญชีอาจารย์ก่อนตั้งรหัสผ่าน',
};

export function LoginFrame({ title, children }: { title: string; children: ReactNode }) {
  return <main className="login-page" aria-labelledby="login-title">
    <div className="login-stack">
      <div className="login-logo"><Database size={22} aria-hidden="true"/><span>Data Mining <small>Interactive Learning</small></span></div>
      <h1 id="login-title">{title}</h1>
      <div className="login-card">{children}</div>
    </div>
  </main>;
}

function PasswordField({ label, value, onChange, creating, disabled }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  creating: boolean;
  disabled: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  return <div className="login-field">
    <label htmlFor={id}>{label}</label>
    <div className="login-password">
      <input id={id} type={show ? 'text' : 'password'} autoComplete={creating ? 'new-password' : 'current-password'}
        autoCapitalize="none" spellCheck={false} required minLength={creating ? MIN_PASSWORD_LENGTH : undefined} maxLength={256} disabled={disabled}
        value={value} onChange={event => onChange(event.target.value)} />
      <button type="button" title={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'} aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
        aria-controls={id} onClick={() => setShow(!show)}>{show ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/> }<span>{show ? 'ซ่อน' : 'ดูรหัส'}</span></button>
    </div>
  </div>;
}

export function PasswordSignIn({ currentName, emailSignIn, googleSignIn, chatGptSignIn, googleError, returnTo }: {
  currentName?: string;
  emailSignIn: boolean;
  googleSignIn: boolean;
  chatGptSignIn: boolean;
  googleError: string | null;
  returnTo: string | null;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback,setFeedback]=useState('');
  const [notice,setNotice]=useState('');
  const [pending,setPending]=useState(false);

  async function send(action:'register'|'login'|'resend'|'forgot'){
    setFeedback(''); setNotice('');
    if(!email.trim()){setFeedback('กรอกอีเมลก่อน');return;}
    if(action==='resend'&&!password){setFeedback('กรอกรหัสผ่านเพื่อขออีเมลยืนยันอีกครั้ง');return;}
    if(action==='register'&&password!==confirmation){setFeedback('รหัสผ่านทั้งสองช่องไม่ตรงกัน');return;}
    setBusy(true);
    try{
      const response=await fetch('/api/auth/password/'+action,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(action==='forgot'?{email}:{email,password,name})});
      const data=await response.json();
      if(!response.ok){
        setFeedback(errors[data.error]||errors.unavailable);
        if(data.error==='unverified')setPending(true);
        return;
      }
      if(data.signedIn){
        window.history.replaceState(null,'','#'+(returnTo||'/home'));
        window.location.reload();return;
      }
      setNotice(action==='forgot'?'หากมีบัญชีนี้ ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลของคุณ':
        'ส่งลิงก์ยืนยันไปที่ '+email+' แล้ว กรุณาเปิดอีเมล กดยืนยัน แล้วกลับมาเข้าสู่ระบบที่หน้านี้');
      setCreating(false); setPending(action!=='forgot'); setPassword(''); setConfirmation('');
    }catch{setFeedback('เชื่อมต่อไม่ได้ กรุณาลองใหม่');}
    finally{setBusy(false);}
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();void send(creating?'register':'login');
  }
  const title = creating ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ';
  return <LoginFrame title={title}>
    <p className="login-note" style={{background:'#f2eeff',padding:12,borderRadius:12,marginBottom:14,color:'#493670'}}>{creating?'ใช้อีเมลที่เปิดอ่านได้ ระบบจะส่งลิงก์ยืนยันให้ก่อนเข้าเรียน':'เข้าสู่ระบบด้วยอีเมลที่ยืนยันแล้วเพื่อเปิดบทเรียน'}</p>
    <form className="login-form" onSubmit={submit} aria-label={title}>
      {creating && <label className="login-field">ชื่อและนามสกุล
        <input autoComplete="name" required maxLength={100} value={name} disabled={busy} onChange={event => setName(event.target.value)}/>
      </label>}
      <label className="login-field">อีเมล
        <input type="email" placeholder="learner@example.com" autoComplete="username" required maxLength={254}
          value={email} disabled={busy} onChange={event => setEmail(event.target.value)}/>
      </label>
      <PasswordField key={title} label="รหัสผ่าน" value={password} onChange={setPassword} creating={creating} disabled={busy}/>
      {creating && <>
        <PasswordField label="ยืนยันรหัสผ่าน" value={confirmation} onChange={setConfirmation} creating disabled={busy}/>
        <p className="login-note">ใช้รหัสผ่านอย่างน้อย {MIN_PASSWORD_LENGTH} ตัวอักษร และใช้รหัสที่ไม่ซ้ำกับบริการอื่น</p>
      </>}
      {notice && <p className="login-note" role="status">{notice}</p>}
      {feedback && <p className="login-error" role="alert">{feedback}</p>}
      <button className="button primary login-submit" type="submit" disabled={busy}>{busy ? 'กำลังดำเนินการ…' : title}</button>
    </form>
    {!creating && <div className="login-switch">
      <button type="button" disabled={busy} onClick={()=>send('forgot')}>ลืมรหัสผ่าน?</button>
      {pending && <p><button type="button" disabled={busy} onClick={()=>send('resend')}>ส่งอีเมลยืนยันอีกครั้ง</button></p>}
    </div>}
    <p className="login-switch">
      {creating ? 'มีบัญชีแล้ว' : 'ยังไม่มีบัญชี'} <button type="button" disabled={busy} onClick={() => {
        setNotice('');setPending(false);setCreating(!creating); setPassword(''); setConfirmation(''); setFeedback('');
      }}>{creating ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</button>
    </p>
  </LoginFrame>;
}
export function AccountPassword(_: {reset?:boolean}){return null;}

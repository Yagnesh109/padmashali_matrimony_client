import React, { useRef, useState } from 'react';
import {
  Edit3,
  FileCheck2,
  Info,
  Lock,
  Plus,
  RotateCw,
  Star,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useLanguage } from '../services/i18n';
import { useStore } from '../services/store';
import { ConfirmModal, FullScreenGalleryModal } from '../components/Common';
import { ImageCropModal } from '../components/ImageCropModal';

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

const RASHI_OPTIONS = [
  'Mesha (Aries)',
  'Vrishabha (Taurus)',
  'Mithuna (Gemini)',
  'Karka (Cancer)',
  'Simha (Leo)',
  'Kanya (Virgo)',
  'Tula (Libra)',
  'Vrishchika (Scorpio)',
  'Dhanu (Sagittarius)',
  'Makara (Capricorn)',
  'Kumbha (Aquarius)',
  'Meena (Pisces)',
  'Unknown',
];

const MARITAL_STATUS_OPTIONS = [
  'Unmarried',
  'Remarriage',
  'Divorced',
  'Widow',
];

const DEFAULT_KNOWN_LANGUAGES = [
  'Telugu',
  'Marathi',
  'Hindi',
  'English',
];

const MOTHER_TONGUE_OPTIONS = [
  'Telugu',
  'Marathi',
  'Hindi',
  'Kannada',
  'Tamil',
  'English',
  'Other',
];

const ProfileBlock: React.FC<{
  title: string;
  rows: [string, string][];
}> = ({ title, rows }) => {
  const { tr } = useLanguage();
  return (
    <div
      className="card"
      style={{
        overflow: 'hidden',
        border: '1px solid #BAE6FD',
        boxShadow: '0 2px 10px rgba(2, 132, 199, 0.05)',
      }}
    >
      <div
        style={{
          padding: '12px 18px',
          background: 'linear-gradient(90deg, rgba(224, 242, 254, 0.75) 0%, rgba(240, 249, 255, 0.9) 100%)',
          borderBottom: '1px solid #BAE6FD',
          fontWeight: 800,
          fontSize: 13,
          letterSpacing: '0.45px',
          color: '#0C4A6E',
        }}
      >
        {tr(title).toUpperCase()}
      </div>
      <div style={{ padding: '4px 18px 8px' }}>
        {rows.map(([k, v], i) => (
          <React.Fragment key={k}>
            {i > 0 && <hr className="dashed-divider" />}
            <div style={{ display: 'flex', gap: 12, padding: '10px 0', fontSize: 13.5, alignItems: 'baseline' }}>
              <div style={{ flex: 2, color: '#64748B', fontWeight: 500 }}>{tr(k)}</div>
              <div style={{ flex: 3, fontWeight: 700, color: '#0F172A', wordBreak: 'break-word' }}>
                {v.trim() || '—'}
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export const MyProfilePage: React.FC<{
  onToast: (msg: string) => void;
}> = ({ onToast }) => {
  const { tr } = useLanguage();
  const {
    currentUser: p,
    uploadPhoto,
    replacePhoto,
    uploadKundli,
    replaceKundli,
    deletePhoto,
    setPrimaryPhoto,
    patchMyProfile,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTarget, setUploadTarget] = useState<{ mode: 'upload' | 'replace'; index: number } | null>(null);
  const [pendingBiodata, setPendingBiodata] = useState<{ file: File; index: number | null } | null>(null);
  const [pendingCrop, setPendingCrop] = useState<{
    file: File;
    mode: 'upload' | 'replace';
    index: number;
  } | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [gallery, setGallery] = useState<{ images: string[]; index: number; title: string } | null>(null);
  const [editing, setEditing] = useState(false);

  // Edit form state
  const [feet, setFeet] = useState(5);
  const [inches, setInches] = useState(5);
  const [maritalStatus, setMaritalStatus] = useState('');
  const [motherTongue, setMotherTongue] = useState('Telugu');
  const [customMotherTongue, setCustomMotherTongue] = useState('');
  const [knownLanguages, setKnownLanguages] = useState('');
  const [customLanguageInput, setCustomLanguageInput] = useState('');
  const [extraLanguages, setExtraLanguages] = useState<string[]>([]);
  const [religion, setReligion] = useState('');
  const [caste, setCaste] = useState('');
  const [gotra, setGotra] = useState('');
  const [timeOfBirth, setTimeOfBirth] = useState('');
  const [placeOfBirth, setPlaceOfBirth] = useState('');
  const [rashi, setRashi] = useState('');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [income, setIncome] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [brothers, setBrothers] = useState('0');
  const [brotherDetails, setBrotherDetails] = useState('');
  const [sisters, setSisters] = useState('0');
  const [sisterDetails, setSisterDetails] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [country, setCountry] = useState('');
  const [phone, setPhone] = useState('');
  const [phone2, setPhone2] = useState('');
  const [phone3, setPhone3] = useState('');

  if (!p) return null;

  const hasBiodata = p.photos.length > 0;
  const biodataUrl = hasBiodata ? p.photos[0] : '';
  const hasKundli = Boolean(p.kundliUrl);
  const kundliUrl = p.kundliUrl;
  const personalPhotos = p.photos.length > 1 ? p.photos.slice(1) : [];
  const personalThumbPhotos =
    p.thumbnailPhotos && p.thumbnailPhotos.length > 1
      ? p.thumbnailPhotos.slice(1)
      : personalPhotos;

  const openEdit = () => {
    const m = p.height.match(/(\d+)\s*ft\s*(\d+)/i);
    setFeet(m ? Number(m[1]) : 5);
    setInches(m ? Number(m[2]) : 5);
    const rawMarital = (p.maritalStatus || '').trim();
    setMaritalStatus(
      MARITAL_STATUS_OPTIONS.includes(rawMarital) ? rawMarital : 'Unmarried'
    );
    const rawMt = p.motherTongue.trim();
    const knownMt = !rawMt || (MOTHER_TONGUE_OPTIONS.includes(rawMt) && rawMt !== 'Other');
    setMotherTongue(knownMt ? rawMt || 'Telugu' : 'Other');
    setCustomMotherTongue(knownMt ? '' : rawMt);
    const parsedLangs = (p.knownLanguages || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const extras = parsedLangs.filter((l) => !DEFAULT_KNOWN_LANGUAGES.includes(l));
    setExtraLanguages(extras);
    setCustomLanguageInput('');
    setKnownLanguages(parsedLangs.join(', '));
    setReligion(p.religion);
    setCaste(p.caste);
    setGotra(p.gotra);
    setTimeOfBirth(p.timeOfBirth);
    setPlaceOfBirth(p.placeOfBirth);
    setRashi(p.rashi);
    setEducation(p.education);
    setOccupation(p.occupation);
    setIncome(p.annualIncome);
    setFatherName(p.fatherName);
    setMotherName(p.motherName);
    setBrothers(p.brothers || '0');
    setBrotherDetails(p.brotherDetails);
    setSisters(p.sisters || '0');
    setSisterDetails(p.sisterDetails);
    setPhone(p.phone || '');
    setPhone2(p.phone2 || '');
    setPhone3(p.phone3 || '');
    setAddressLine(p.addressLine);
    setCity(p.city);
    setStateVal(p.state);
    setCountry(p.country);
    setEditing(true);
  };

  const triggerPick = (mode: 'upload' | 'replace', index: number) => {
    setUploadTarget({ mode, index });
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !uploadTarget) return;
    if (file.size > MAX_PHOTO_BYTES) {
      onToast('Image must be smaller than 8 MB.');
      return;
    }

    // Open crop modal for all photos (including Biodata)
    setPendingCrop({
      file,
      mode: uploadTarget.mode,
      index: uploadTarget.index,
    });
  };

  const handleConfirmCrop = async (croppedFile: File) => {
    if (!pendingCrop || busy) return;
    const target = pendingCrop;
    setPendingCrop(null);

    if (target.index === 0) {
      setPendingBiodata({
        file: croppedFile,
        index: target.mode === 'replace' ? 0 : null,
      });
      return;
    }

    setBusy(true);
    try {
      if (target.index === -1) {
        if (target.mode === 'replace') {
          await replaceKundli(croppedFile, croppedFile.name);
          onToast('Kundli replaced successfully.');
        } else {
          await uploadKundli(croppedFile, croppedFile.name);
          onToast('Kundli uploaded successfully.');
        }
      } else if (target.mode === 'replace') {
        await replacePhoto(target.index, croppedFile, croppedFile.name);
        onToast('Photo replaced successfully.');
      } else {
        await uploadPhoto(croppedFile, croppedFile.name);
        onToast('Photo uploaded successfully.');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const selectedLangs = knownLanguages
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (selectedLangs.length === 0) {
      onToast('Please select at least one known language.');
      return;
    }

    setBusy(true);
    try {
      const heightCm = Math.round((feet * 12 + inches) * 2.54);
      await patchMyProfile({
        height_cm: heightCm,
        marital_status: maritalStatus.trim() || null,
        mother_tongue:
          motherTongue === 'Other'
            ? customMotherTongue.trim() || null
            : motherTongue.trim() || null,
        known_languages: knownLanguages.trim() || null,
        contact_number: phone.trim() || null,
        contact_number_2: phone2.trim() || null,
        contact_number_3: phone3.trim() || null,
        religion: religion.trim() || null,
        caste: caste.trim() || null,
        gotra: gotra.trim() || null,
        education: education.trim() || null,
        occupation: occupation.trim() || null,
        income: income.trim() || null,
        horoscope_details: {
          time_of_birth: timeOfBirth.trim(),
          place_of_birth: placeOfBirth.trim(),
          rashi: rashi.trim(),
        },
        family_details: {
          father: fatherName.trim(),
          mother: motherName.trim(),
          brothers: brothers.trim(),
          brother_details: brotherDetails.trim(),
          sisters: sisters.trim(),
          sister_details: sisterDetails.trim(),
        },
        address: {
          full_address: addressLine.trim(),
          city: city.trim(),
          state: stateVal.trim(),
          country: country.trim(),
        },
      });
      setEditing(false);
      onToast('Profile updated successfully.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    const labelStyle: React.CSSProperties = {
      display: 'block',
      fontSize: 12,
      fontWeight: 600,
      color: '#475569',
      marginBottom: 4,
    };

    const lockedField = (label: string, value: string) => (
      <div
        key={label}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 12px',
          borderRadius: 12,
          background: '#F8FAFC',
          border: '1px solid #E2E8F0',
        }}
      >
        <div>
          <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{tr(label)}</div>
          <div style={{ fontSize: 14, color: '#0F172A', fontWeight: 600, marginTop: 2 }}>
            {value.trim() || '—'}
          </div>
        </div>
        <Lock size={15} color="#94A3B8" />
      </div>
    );

    return (
      <form
        onSubmit={handleSaveEdit}
        style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 20, color: '#0C4A6E' }}>{tr('Edit Profile')}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>
              {tr('Cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? '...' : tr('Save')}
            </button>
          </div>
        </div>

        {/* Locked Details */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('Locked Details')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {lockedField('Unique ID', p.uniqueId || '—')}
            {lockedField('Name', p.fullName)}
            {lockedField('Date of Birth', p.dob ? `${p.dob} (${p.age} yrs)` : `${p.age} yrs`)}
          </div>
        </div>

        {/* 1. Basic Details */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('1. Basic Details')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('Height (Feet)')}</label>
              <select className="input-field" value={feet} onChange={(e) => setFeet(Number(e.target.value))}>
                {[3, 4, 5, 6, 7, 8].map((f) => <option key={f} value={f}>{f} ft</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>{tr('Height (Inches)')}</label>
              <select className="input-field" value={inches} onChange={(e) => setInches(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i).map((i) => (
                  <option key={i} value={i}>{i} in</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={labelStyle}>{tr('Marital Status')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
              {MARITAL_STATUS_OPTIONS.map((option) => {
                const selected = maritalStatus === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMaritalStatus(option)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 999,
                      fontSize: 13,
                      fontWeight: selected ? 700 : 500,
                      border: selected ? '1.5px solid #0284C7' : '1px solid #CBD5E1',
                      background: selected ? '#E0F2FE' : '#FFFFFF',
                      color: selected ? '#0C4A6E' : '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    {tr(option)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label style={labelStyle}>{tr('Mother Tongue')}</label>
            <select className="input-field" value={motherTongue} onChange={(e) => setMotherTongue(e.target.value)}>
              {MOTHER_TONGUE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>{tr('Known Languages')} *</label>
            {(() => {
              const selectedSet = new Set(
                knownLanguages
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              );
              const allLangs = [...DEFAULT_KNOWN_LANGUAGES, ...extraLanguages];
              const toggleLang = (lang: string) => {
                const next = new Set(selectedSet);
                if (next.has(lang)) next.delete(lang);
                else next.add(lang);
                setKnownLanguages(Array.from(next).join(', '));
              };
              const addCustomLang = () => {
                const cleaned = customLanguageInput.trim();
                if (!cleaned) return;
                if (!allLangs.some((l) => l.toLowerCase() === cleaned.toLowerCase())) {
                  setExtraLanguages((prev) => [...prev, cleaned]);
                }
                const next = new Set(selectedSet);
                next.add(cleaned);
                setKnownLanguages(Array.from(next).join(', '));
                setCustomLanguageInput('');
              };
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {allLangs.map((lang) => (
                      <label
                        key={lang}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          borderRadius: 999,
                          border: selectedSet.has(lang) ? '1.5px solid #0284C7' : '1px solid #CBD5E1',
                          background: selectedSet.has(lang) ? '#E0F2FE' : '#FFFFFF',
                          color: selectedSet.has(lang) ? '#0C4A6E' : '#334155',
                          fontSize: 13,
                          fontWeight: selectedSet.has(lang) ? 600 : 500,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedSet.has(lang)}
                          onChange={() => toggleLang(lang)}
                        />
                        <span>{lang}</span>
                      </label>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input-field"
                      placeholder="Add other language"
                      value={customLanguageInput}
                      onChange={(e) => setCustomLanguageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomLang();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={addCustomLang}
                      style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
                    >
                      <Plus size={15} />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
          {motherTongue === 'Other' && (
            <div>
              <label style={labelStyle}>{tr('Enter Mother Tongue')}</label>
              <input
                className="input-field"
                placeholder="Enter Mother Tongue"
                value={customMotherTongue}
                onChange={(e) => setCustomMotherTongue(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* 2. Community */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('2. Community')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('Religion')}</label>
              <input className="input-field" value={religion} onChange={(e) => setReligion(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Caste')}</label>
              <input className="input-field" value={caste} onChange={(e) => setCaste(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Gotra')}</label>
              <input className="input-field" value={gotra} onChange={(e) => setGotra(e.target.value)} />
            </div>
          </div>
        </div>

        {/* 3. Horoscope */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('3. Horoscope')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('Time of Birth')}</label>
              <input
                className="input-field"
                placeholder="e.g. 08:30 AM"
                value={timeOfBirth}
                onChange={(e) => setTimeOfBirth(e.target.value)}
              />
            </div>
            <div>
              <label style={labelStyle}>{tr('Place of Birth')}</label>
              <input className="input-field" value={placeOfBirth} onChange={(e) => setPlaceOfBirth(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Rashi')}</label>
              <select className="input-field" value={RASHI_OPTIONS.includes(rashi) ? rashi : ''} onChange={(e) => setRashi(e.target.value)}>
                <option value="">Select Rashi</option>
                {RASHI_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* 4. Education & Career */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('4. Education & Career')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('Qualification')}</label>
              <input className="input-field" value={education} onChange={(e) => setEducation(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Occupation')}</label>
              <input className="input-field" value={occupation} onChange={(e) => setOccupation(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Income')}</label>
              <input className="input-field" type="text" value={income} onChange={(e) => setIncome(e.target.value)} />
            </div>
          </div>
        </div>

        {/* 5. Family */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('5. Family')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('Father')}</label>
              <input className="input-field" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Mother')}</label>
              <input className="input-field" value={motherName} onChange={(e) => setMotherName(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Brothers')}</label>
              <input className="input-field" type="number" min={0} max={20} value={brothers} onChange={(e) => setBrothers(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Sisters')}</label>
              <input className="input-field" type="number" min={0} max={20} value={sisters} onChange={(e) => setSisters(e.target.value)} />
            </div>
          </div>
          <div>
            <label style={labelStyle}>{tr('Brother Details')}</label>
            <textarea className="input-field" rows={2} value={brotherDetails} onChange={(e) => setBrotherDetails(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>{tr('Sister Details')}</label>
            <textarea className="input-field" rows={2} value={sisterDetails} onChange={(e) => setSisterDetails(e.target.value)} />
          </div>
        </div>

        {/* 6. Contact & Address */}
        <div className="card" style={{ padding: 18, display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: '#0284C7' }}>{tr('6. Contact & Address')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('Phone 1')}</label>
              <input className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Phone 2')}</label>
              <input className="input-field" value={phone2} onChange={(e) => setPhone2(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Phone 3')}</label>
              <input className="input-field" value={phone3} onChange={(e) => setPhone3(e.target.value)} />
            </div>
          </div>
          <div>
            <label style={labelStyle}>{tr('Address')}</label>
            <textarea className="input-field" rows={2} value={addressLine} onChange={(e) => setAddressLine(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            <div>
              <label style={labelStyle}>{tr('City')}</label>
              <input className="input-field" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('State')}</label>
              <input className="input-field" value={stateVal} onChange={(e) => setStateVal(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{tr('Country')}</label>
              <input className="input-field" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy}
          style={{ width: '100%', padding: '13px 16px', fontSize: 15, fontWeight: 700 }}
        >
          {busy ? tr('Saving...') : tr('Save Changes')}
        </button>
      </form>
    );
  }

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          color: '#64748B',
          fontSize: 13,
          lineHeight: 1.45,
          padding: '2px 2px',
        }}
      >
        <Info size={16} color="#94A3B8" style={{ marginTop: 2, flexShrink: 0 }} />
        <span>
          {tr('Keep your profile details correct and updated so others see the right information about you.')}
        </span>
      </div>

      {/* Profile Header Card */}
      <div
        className="card profile-header-card"
        style={{
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%)',
          border: '1px solid #BAE6FD',
          boxShadow: '0 4px 14px rgba(2, 132, 199, 0.08)',
        }}
      >
        <div className="profile-header-info">
          <h2 className="profile-header-title" style={{ color: '#0C4A6E' }}>{p.fullName}</h2>
          <div className="profile-header-meta">
            <span
              style={{
                display: 'inline-block',
                padding: '2px 10px',
                borderRadius: 999,
                border: '1.5px solid #0284C7',
                backgroundColor: '#FFFFFF',
                color: '#0369A1',
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: '0.3px',
              }}
            >
              {p.uniqueId || '—'}
            </span>
            {p.city ? <span style={{ fontWeight: 500 }}>• {p.city}</span> : null}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary profile-header-edit-btn"
          onClick={openEdit}
          style={{ borderRadius: 12, padding: '10px 16px' }}
        >
          <Edit3 size={16} />
          <span>{tr('Edit Profile')}</span>
        </button>
      </div>

      {/* Separate Biodata & Kundli Sections */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        <div className="card" style={{ padding: 16, border: '1px solid #E2E8F0', boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, fontSize: 15.5, color: '#0C4A6E' }}>{tr('Biodata')}</span>
              <span
                style={{
                  padding: '2px 9px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  background: hasBiodata ? '#DCFCE7' : '#F1F5F9',
                  color: hasBiodata ? '#15803D' : '#64748B',
                }}
              >
                {hasBiodata ? tr('Uploaded') : tr('Not Uploaded')}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => triggerPick(hasBiodata ? 'replace' : 'upload', 0)}
              style={{ padding: '6px 12px', fontSize: 13, borderRadius: 10 }}
            >
              <Upload size={15} />
              <span>{hasBiodata ? tr('Replace') : tr('Upload')}</span>
            </button>
          </div>
          <div
            onClick={() => {
              if (hasBiodata) {
                setGallery({ images: [biodataUrl], index: 0, title: tr('Biodata') });
              } else if (!busy) {
                triggerPick('upload', 0);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: 12,
              borderRadius: 14,
              background: hasBiodata ? '#F0F9FF' : '#F8FAFC',
              border: hasBiodata ? '1px solid #BAE6FD' : '1.5px dashed #CBD5E1',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 60,
                height: 78,
                borderRadius: 10,
                background: hasBiodata ? '#DCFCE7' : '#FFFFFF',
                border: hasBiodata ? '1px solid #86EFAC' : '1.5px dashed #CBD5E1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {hasBiodata ? (
                <FileCheck2 size={26} color="#16A34A" />
              ) : (
                <Upload size={22} color="#94A3B8" />
              )}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: hasBiodata ? '#0F172A' : '#475569' }}>
                {tr('Biodata Document')}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                {hasBiodata ? tr('Tap to view full screen') : tr('Upload your biodata card image')}
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 16, border: '1px solid #E2E8F0', boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 800, fontSize: 15.5, color: '#0C4A6E' }}>
                {tr('Kundli')} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748B' }}>({tr('Optional')})</span>
              </span>
              <span
                style={{
                  padding: '2px 9px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  background: hasKundli ? '#DCFCE7' : '#F1F5F9',
                  color: hasKundli ? '#15803D' : '#64748B',
                }}
              >
                {hasKundli ? tr('Uploaded') : tr('Not Uploaded')}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => triggerPick(hasKundli ? 'replace' : 'upload', -1)}
              style={{ padding: '6px 12px', fontSize: 13, borderRadius: 10 }}
            >
              <Upload size={15} />
              <span>{hasKundli ? tr('Replace') : tr('Upload')}</span>
            </button>
          </div>
          <div
            onClick={() => {
              if (hasKundli) {
                setGallery({ images: [kundliUrl], index: 0, title: tr('Kundli') });
              } else if (!busy) {
                triggerPick('upload', -1);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: 12,
              borderRadius: 14,
              background: hasKundli ? '#F0F9FF' : '#F8FAFC',
              border: hasKundli ? '1px solid #BAE6FD' : '1.5px dashed #CBD5E1',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 60,
                height: 78,
                borderRadius: 10,
                background: hasKundli ? '#DCFCE7' : '#FFFFFF',
                border: hasKundli ? '1px solid #86EFAC' : '1.5px dashed #CBD5E1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {hasKundli ? (
                <FileCheck2 size={26} color="#16A34A" />
              ) : (
                <Upload size={22} color="#94A3B8" />
              )}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: hasKundli ? '#0F172A' : '#475569' }}>
                {tr('Kundli Image')}
              </div>
              <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                {hasKundli ? tr('Tap to view full screen') : tr('Optional — Upload your kundli image')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Photos Section (up to 3) */}
      <div
        className="card"
        style={{
          padding: 16,
          border: '1px solid #E2E8F0',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 800, fontSize: 15.5, color: '#0C4A6E' }}>
            {tr('My Photo Gallery')} <span style={{ fontSize: 13, fontWeight: 600, color: '#64748B' }}>({personalPhotos.length}/3)</span>
          </span>
          {p.photos.length < 4 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => triggerPick('upload', p.photos.length)}
              className="btn btn-outline"
              style={{
                padding: '6px 12px',
                fontSize: 13,
                borderRadius: 10,
              }}
            >
              <Upload size={15} />
              <span>Add Photo</span>
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
          {[0, 1, 2].map((slotIdx) => {
            const url = personalPhotos[slotIdx];
            const label = slotIdx === 0 ? 'Profile Image' : 'Personal Image';
            if (!url) {
              return (
                <div
                  key={`empty-${slotIdx}`}
                  style={{
                    borderRadius: 14,
                    border: '1px solid #E2E8F0',
                    background: '#ffffff',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      padding: '7px 8px',
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#0369A1',
                      background: '#F0F9FF',
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    {label}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => triggerPick('upload', p.photos.length)}
                    style={{
                      flex: 1,
                      minHeight: 150,
                      margin: 10,
                      borderRadius: 12,
                      border: '1.5px dashed #BAE6FD',
                      background: '#F4FAFF',
                      color: '#0284C7',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    <Upload size={20} />
                    <span>Add Photo</span>
                  </button>
                </div>
              );
            }

            const actualIdx = slotIdx + 1;
            const isPrimary = p.primaryPhotoIndex === actualIdx;
            const thumbUrl = personalThumbPhotos[slotIdx] || url;
            return (
              <div
                key={url}
                style={{
                  borderRadius: 14,
                  border: `1.5px solid ${isPrimary ? '#0284C7' : '#E2E8F0'}`,
                  boxShadow: isPrimary ? '0 4px 12px rgba(2, 132, 199, 0.12)' : 'none',
                  overflow: 'hidden',
                  background: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    padding: '7px 8px',
                    textAlign: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#0369A1',
                    background: isPrimary ? '#E0F2FE' : '#F8FAFC',
                    borderBottom: '1px solid #E2E8F0',
                  }}
                >
                  {label}
                </div>
                <img
                  src={thumbUrl}
                  alt={`Photo ${slotIdx + 1}`}
                  onClick={() =>
                    setGallery({ images: personalPhotos, index: slotIdx, title: p.fullName })
                  }
                  style={{
                    width: '100%',
                    height: 200,
                    objectFit: 'contain',
                    background: '#F8FAFC',
                    cursor: 'pointer',
                    display: 'block',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4, padding: '6px 8px', fontSize: 11.5 }}>
                  <button
                    type="button"
                    disabled={isPrimary || busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await setPrimaryPhoto(actualIdx);
                        onToast('Primary photo updated.');
                      } catch (err) {
                        onToast(err instanceof Error ? err.message : 'Failed to set primary photo');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    style={{
                      background: 'none',
                      border: 0,
                      cursor: isPrimary ? 'default' : 'pointer',
                      color: isPrimary ? '#0284C7' : '#64748B',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: 0,
                    }}
                  >
                    <Star size={13} fill={isPrimary ? '#0284C7' : 'none'} />
                    <span>{isPrimary ? tr('Primary') : tr('Set Primary')}</span>
                  </button>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      title={tr('Replace')}
                      disabled={busy}
                      onClick={() => triggerPick('replace', actualIdx)}
                      style={{ background: 'none', border: 0, cursor: 'pointer', color: '#0284C7', padding: 2 }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      title={tr('Delete')}
                      disabled={busy || p.photos.length <= 2}
                      onClick={() => setDeleteIndex(actualIdx)}
                      style={{
                        background: 'none',
                        border: 0,
                        cursor: p.photos.length <= 2 ? 'not-allowed' : 'pointer',
                        color: p.photos.length <= 2 ? '#CBD5E1' : '#DC2626',
                        padding: 2,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ProfileBlock
        title="1. Basic Details"
        rows={[
          ['Name', p.fullName],
          ['Gender', p.role === 'BRIDE' ? 'Female' : 'Male'],
          ['Date of Birth', p.dob ? `${p.dob} (${p.age} yrs)` : `${p.age} yrs`],
          ['Height', p.height],
          ['Marital Status', p.maritalStatus],
          ['Mother Tongue', p.motherTongue],
          ['Known Languages', p.knownLanguages],
        ]}
      />
      <ProfileBlock
        title="2. Community"
        rows={[
          ['Religion', p.religion],
          ['Caste', p.caste],
          ['Gotra', p.gotra],
        ]}
      />
      <ProfileBlock
        title="3. Horoscope"
        rows={[
          ['Time of Birth', p.timeOfBirth],
          ['Place of Birth', p.placeOfBirth],
          ['Rashi', p.rashi],
        ]}
      />
      <ProfileBlock
        title="4. Education & Career"
        rows={[
          ['Qualification', p.education],
          ['Occupation', p.occupation],
          ['Income', p.annualIncome],
        ]}
      />
      <ProfileBlock
        title="5. Family"
        rows={[
          ['Father', p.fatherName],
          ['Mother', p.motherName],
          ['Brothers', p.brothers],
          ['Brother Details', p.brotherDetails],
          ['Sisters', p.sisters],
          ['Sister Details', p.sisterDetails],
        ]}
      />
      <ProfileBlock
        title="6. Contact & Address"
        rows={[
          ['Phone 1', p.phone],
          ['Phone 2', p.phone2],
          ['Phone 3', p.phone3],
          ['Address', p.addressLine],
          ['City', p.city],
          ['State', p.state],
          ['Country', p.country],
        ]}
      />

      {pendingCrop && (
        <ImageCropModal
          file={pendingCrop.file}
          title={tr('Crop Photo')}
          busy={busy}
          onCancel={() => setPendingCrop(null)}
          onConfirm={handleConfirmCrop}
        />
      )}

      {gallery && (
        <FullScreenGalleryModal
          images={gallery.images}
          initialIndex={gallery.index}
          title={gallery.title}
          onClose={() => setGallery(null)}
        />
      )}

      <ConfirmModal
        open={pendingBiodata !== null}
        title="Save Biodata Changes?"
        message="Are you sure you want to save this biodata image?"
        confirmLabel="Save"
        busy={busy}
        onCancel={() => setPendingBiodata(null)}
        onConfirm={async () => {
          if (!pendingBiodata) return;
          setBusy(true);
          try {
            if (pendingBiodata.index !== null) {
              await replacePhoto(
                pendingBiodata.index,
                pendingBiodata.file,
                pendingBiodata.file.name
              );
            } else {
              await uploadPhoto(pendingBiodata.file, pendingBiodata.file.name);
            }
            setPendingBiodata(null);
            onToast('Biodata updated successfully.');
          } catch (err) {
            onToast(err instanceof Error ? err.message : 'Failed to save biodata');
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        open={deleteIndex !== null}
        title="Delete Photo?"
        message="Are you sure you want to delete this photo?"
        confirmLabel="Delete"
        danger
        busy={busy}
        onCancel={() => setDeleteIndex(null)}
        onConfirm={async () => {
          if (deleteIndex === null) return;
          setBusy(true);
          try {
            await deletePhoto(deleteIndex);
            setDeleteIndex(null);
            onToast('Photo deleted.');
          } catch (err) {
            onToast(err instanceof Error ? err.message : 'Delete failed');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
};

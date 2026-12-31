import React from 'react'

const menu = [
  ['grams','Porsiyon (g)'],['kcal','Enerji (kcal)'],['protein','Protein (g)'],['carbs','Karbonhidrat (g)'],['fat','Yağ (g)'],
  ['ingredients','İçindekiler'],['allergens','Alerjenler'],['tags','Etiketler (virgülle ayırın)'],
  ['isNew','Yeni ürün','checkbox'],['categoryPhoto','Kategori fotoğrafı (HTTPS)'],
  ['headline','Vitrin başlığı'],['cover','Vitrin görseli (HTTPS)'],['starts','İlk gün','date'],['ends','Son gün','date'],
  ['announcement','Uygulama içi duyuru']
]
const venue = [['floor','Kat ve tarif'],['restricted','Sınırlı erişim','checkbox'],['alwaysOpen','Her gün 24 saat açık','checkbox'],
  ...['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'].map((label,i)=>['day'+i,label])]
export default function DisplayFields({location,form,set}) {
  return <fieldset className="grid grid-cols-2 gap-3 rounded-xl p-4 bg-green-50">
    <legend className="font-bold text-green-900">{location?'Erişim saatleri':'Mobil menü ve vitrin'}</legend>
    <small className="col-span-2">{location?'Örnek 08:30-20:00 veya Kapalı. Bilinmiyorsa boş bırakın.':'Bilmediğiniz değerleri boş bırakın. Vitrin ve duyuru tarihleri Türkiye saatine göredir.'}</small>
    {(location?venue:menu).map(([key,label,type='text'])=>{
      const macro=['protein','carbs','fat'].includes(key)
      const value=(macro?form.macros?.[key]:form[key])??''
      return <label key={key} className="text-sm text-green-950">{label}
        <input type={type} disabled={key.startsWith('day') && form.alwaysOpen}
          className={type==='checkbox'?'ml-2':'block w-full p-2 rounded-lg border mt-1'}
          {...(type==='checkbox'?{checked:!!value}:{value:Array.isArray(value)?value.join(', '):value})}
          onChange={e=>{
            const next=type==='checkbox'?e.target.checked:e.target.value
            set({...form,...(macro?{macros:{...form.macros,[key]:next}}:{[key]:next})})
          }}/>
      </label>
    })}
  </fieldset>
}

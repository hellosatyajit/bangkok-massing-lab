import {evidenceStatus, type EvidenceRecord, type EvidenceStore} from './evidence';
import './evidence-panel.css';

export type EvidenceField={key:string;label:string;value:string;binding:string};

export function mountEvidencePanel(container:HTMLElement,onChange:(key:string,record:EvidenceRecord|undefined)=>void):{update:(fields:EvidenceField[],store:EvidenceStore)=>void} {
  const panel=document.createElement('div');
  panel.className='evidence-panel';
  const heading=document.createElement('h3');
  heading.textContent='Field evidence';
  const intro=document.createElement('p');
  intro.className='note';
  intro.textContent='Record a source for the selected input. Metadata does not authenticate a source or establish legal approval.';
  const form=document.createElement('form');
  form.noValidate=true;
  function labeled<T extends HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>(id:string,label:string,control:T):T {
    const element=document.createElement('label');
    element.htmlFor=id;
    element.textContent=label;
    control.id=id;
    form.append(element,control);
    return control;
  }
  const fieldSelect=labeled('evidence-field','Input',document.createElement('select'));
  const value=document.createElement('p');
  value.className='evidence-value';
  const status=document.createElement('p');
  status.id='evidence-status';
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  form.append(value,status);
  const kind=labeled('evidence-kind','Evidence kind',document.createElement('select'));
  const kinds:[EvidenceRecord['kind'],string][]=[['user-assumed','User assumed'],['official-GIS-screening','Official GIS screening'],['professional-survey-design','Professional survey / design'],['authority-record','Authority record']];
  for(const [key,label] of kinds) {
    const option=document.createElement('option');
    option.value=key;
    option.textContent=label;
    kind.append(option);
  }
  const issuer=labeled('evidence-issuer','Issuer / author',document.createElement('input'));
  const reference=labeled('evidence-reference','Document / record reference',document.createElement('input'));
  const date=labeled('evidence-date','Source date',document.createElement('input'));
  date.type='date';
  const url=labeled('evidence-url','Source URL (http or https)',document.createElement('input'));
  url.type='url';
  const notes=labeled('evidence-notes','Notes (optional)',document.createElement('textarea'));
  notes.rows=2;
  const requirements=document.createElement('p');
  requirements.className='note';
  requirements.textContent='Source records require an issuer, reference, valid source date, and source URL. User assumptions may leave these blank.';
  const feedback=document.createElement('p');
  feedback.id='evidence-feedback';
  feedback.setAttribute('role','alert');
  feedback.hidden=true;
  const actions=document.createElement('div');
  actions.className='evidence-actions';
  const save=document.createElement('button');
  save.id='evidence-save';
  save.type='submit';
  save.textContent='Save evidence';
  const remove=document.createElement('button');
  remove.id='evidence-remove';
  remove.type='button';
  remove.textContent='Remove';
  actions.append(save,remove);
  form.append(requirements,feedback,actions);
  panel.append(heading,intro,form);
  container.replaceChildren(panel);
  let fields:EvidenceField[]=[];
  let store:EvidenceStore={};
  let editorIdentity='';
  const selected=()=>fields.find(field=>field.key===fieldSelect.value);
  function render() {
    const field=selected();
    const record=field?store[field.key]:undefined;
    value.textContent=field?`Current value: ${field.value}`:'No evidence inputs available.';
    const state=field&&record&&record.binding!==field.binding?'stale':evidenceStatus(record,field?.binding??'');
    const labels={missing:'No evidence recorded',assumed:'User assumed · no authenticated source',incomplete:'Incomplete source metadata',stale:'Stale evidence · input changed since this source was saved', 'source-recorded':'Source recorded · not authenticated'};
    status.textContent=labels[state];
    status.dataset.state=state;
    const identity=JSON.stringify([field?.key,record]);
    if(editorIdentity!==identity) {
      editorIdentity=identity;
      kind.value=record?.kind??'user-assumed';
      issuer.value=record?.issuer??'';
      reference.value=record?.reference??'';
      date.value=record?.date??'';
      url.value=record?.url??'';
      notes.value=record?.notes??'';
      feedback.hidden=true;
    }
    for(const control of [fieldSelect,kind,issuer,reference,date,url,notes,save]) control.disabled=!field;
    remove.disabled=!record;
  }
  fieldSelect.addEventListener('change',render);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const field=selected();
    if(!field) return;
    const record:EvidenceRecord={kind:kind.value as EvidenceRecord['kind'],issuer:issuer.value.trim(),reference:reference.value.trim(),date:date.value.trim(),url:url.value.trim(),notes:notes.value.trim(),binding:field.binding};
    const errors:string[]=[];
    const sourced=record.kind!=='user-assumed';
    if(sourced&&!record.issuer) errors.push('Enter an issuer or author.');
    if(sourced&&!record.reference) errors.push('Enter a document or record reference.');
    if(sourced&&!record.date) errors.push('Enter a source date.');
    if(record.date) {
      const parsed=new Date(`${record.date}T00:00:00.000Z`);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(record.date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==record.date||record.date>new Date().toISOString().slice(0,10)) errors.push('Source date must be a real date on or before today.');
    } else if(date.validity.badInput) errors.push('Enter a valid source date.');
    if(sourced&&!record.url) errors.push('Enter a source URL.');
    if(record.url) {
      try {
        const parsed=new URL(record.url);
        if(!/^https?:\/\//i.test(record.url)||!['http:','https:'].includes(parsed.protocol)||!parsed.hostname) throw new Error('url');
      } catch { errors.push('Source URL must be a complete http:// or https:// address.'); }
    }
    for(const [name,text,limit] of [['Issuer',record.issuer,300],['Reference',record.reference,500],['Source URL',record.url,2048],['Notes',record.notes,4000]] as const) if(text.length>limit) errors.push(`${name} must contain at most ${limit} characters.`);
    if(!record.binding||record.binding.length>100000) errors.push('This input cannot be bound to evidence. Update the input and try again.');
    if(errors.length) {
      feedback.textContent=errors.join(' ');
      feedback.hidden=false;
      return;
    }
    store={...store,[field.key]:record};
    render();
    onChange(field.key,record);
  });
  remove.addEventListener('click',()=>{
    const field=selected();
    if(!field) return;
    store={...store};
    delete store[field.key];
    render();
    onChange(field.key,undefined);
  });
  render();
  return {update(nextFields,nextStore) {
    const previous=fieldSelect.value;
    fields=nextFields;
    store=nextStore;
    fieldSelect.replaceChildren();
    for(const field of fields) {
      const option=document.createElement('option');
      option.value=field.key;
      option.textContent=field.label;
      fieldSelect.append(option);
    }
    if(fields.some(field=>field.key===previous)) fieldSelect.value=previous;
    render();
  }};
}

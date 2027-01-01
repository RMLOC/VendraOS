export function identifyDocument(value: string): {digits:string; type?:'cpf'|'cnpj'; valid:boolean} {
  const input = value.trim();
  if (!input) return {digits:'',valid:true};
  if (!/^[\d.\/\-\s]+$/.test(input)) return {digits:'',valid:false};
  const digits = input.replace(/\D/g,'');
  const type = digits.length === 11 ? 'cpf' : digits.length === 14 ? 'cnpj' : undefined;
  return {digits,type,valid:!!type};
}

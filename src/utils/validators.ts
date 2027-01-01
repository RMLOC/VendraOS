export const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const isValidCNPJ = (cnpj: string): boolean => {
  const clean = cnpj.replace(/\D/g, '');
  if (clean.length !== 14) return false;
  // Validação básica - verifica dígitos
  return /^\d+$/.test(clean);
};

export const isValidCPF = (cpf: string): boolean => {
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  // Validação básica - verifica dígitos
  return /^\d+$/.test(clean);
};

export const isValidPhone = (phone: string): boolean => {
  const clean = phone.replace(/\D/g, '');
  return clean.length >= 10 && clean.length <= 11;
};

export const validateSKU = (sku: string): boolean => {
  return sku.length > 0 && sku.length <= 50;
};

export const isNumeric = (value: string): boolean => {
  return /^\d+(\.\d+)?$/.test(value);
};

export const isPositiveInteger = (value: string): boolean => {
  return /^\d+$/.test(value);
};

export const formatMoney = (value: number): string => {
  return `R$ ${value.toFixed(2)}`;
};
# Teste Rápido - 5 Minutos

Guia rápido para validar que tudo está funcionando.

## ⚡ Teste em 5 Minutos

### 1. Iniciar Aplicação (30 segundos)
```bash
npm run dev
```
Acesse: http://localhost:3000

### 2. Fazer Login (30 segundos)
- Email: `admin@minhaloja.com`
- Senha: (a que você definiu)

### 3. Testar PDV Básico (1 minuto)
1. Pressione **F2**
2. Digite nome de um produto (ex: "produto")
3. Pressione **Enter** para adicionar
4. Clique em **"+"** para aumentar quantidade
5. Digite **10** no campo "Desconto global"
6. Selecione **Dinheiro**
7. Digite **100** em "Recebido"
8. Veja o troco ser calculado
9. Clique em **"Finalizar Venda"**
10. Feche o recibo

**✅ Se funcionou**: Produto foi vendido, estoque diminuiu

### 4. Testar Venda Livre (1 minuto)
1. No PDV, clique em **"+ Venda Livre"**
2. Preencha:
   - Descrição: "Serviço Teste"
   - Preço: "50"
   - Quantidade: "2"
3. Clique em **"Adicionar Venda Livre"**
4. Veja o item com badge **"LIVRE"**
5. Selecione **PIX**
6. Clique em **"Finalizar Venda"**

**✅ Se funcionou**: Item foi vendido sem afetar estoque

### 5. Testar Histórico (1 minuto)
1. Pressione **F8**
2. Veja a lista de vendas
3. Clique em **"Ver"** em uma venda
4. Veja os detalhes no modal
5. Feche o modal

**✅ Se funcionou**: Histórico carrega e mostra detalhes

### 6. Testar Cancelamento (1 minuto)
1. No histórico, clique em **"Ver"** em uma venda concluída
2. Clique em **"Cancelar Venda"**
3. Confirme
4. Veja que o status mudou para "cancelled"

**✅ Se funcionou**: Venda foi cancelada e estoque retornado

### 7. Testar Exportação (30 segundos)
1. No histórico, clique em **"Exportar CSV"**
2. Veja o arquivo ser baixado
3. Abra no Excel (se tiver)

**✅ Se funcionou**: CSV foi baixado corretamente

## 🎯 Resultado

Se todos os testes passaram:
- ✅ Sistema está funcionando
- ✅ Pronto para uso
- ✅ Pode treinar a equipe

Se algo falhou:
- ❌ Verifique o console (F12)
- ❌ Veja os erros no terminal
- ❌ Confirme que não há erros de compilação

## 🐛 Problemas Comuns

### "Produto não encontrado"
- Certifique-se que cadastrou produtos no estoque
- Vá em Estoque → Novo Produto

### "Não consigo cancelar"
- Só vendas "Concluídas" podem ser canceladas
- Verifique se a venda não está já cancelada

### "Estoque não retorna"
- Venda livre não tem estoque para retornar
- Verifique se o produto tinha estoque antes

### "CSV não abre"
- Use Excel ou Google Sheets
- Selecione "Separado por ponto e vírgula"

## 📊 Teste Completo (30 minutos)

Se quiser testar mais a fundo, use o arquivo `TEST_CHECKLIST.md` que tem todos os casos de teste organizados.

## ✨ Pronto!

Se passou no teste rápido de 5 minutos, o sistema está **100% funcional**.

**Dica**: Use F8 frequentemente para ver o histórico e confirmar que as vendas estão sendo registradas.

---

**Tempo total**: ~5 minutos  
**Dificuldade**: Muito fácil  
**Resultado esperado**: Tudo funcionando ✅
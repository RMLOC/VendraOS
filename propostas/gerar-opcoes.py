from pathlib import Path
p=Path('propostas')
defs="""<defs>
<linearGradient id="dark" x2="1" y2="1"><stop stop-color="#101e24"/><stop offset="1" stop-color="#27443e"/></linearGradient>
<linearGradient id="mint" x2="1" y2="1"><stop stop-color="#c3f5d5"/><stop offset="1" stop-color="#51b99e"/></linearGradient>
<linearGradient id="blue" x2="1" y2="1"><stop stop-color="#2439b6"/><stop offset="1" stop-color="#7288ff"/></linearGradient>
<linearGradient id="sand" x2="1" y2="1"><stop stop-color="#e8d5bc"/><stop offset="1" stop-color="#b79876"/></linearGradient>
<pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#8493a8" opacity=".25"/></pattern>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>
</defs>"""
def logo(x,y,color,accent):
 return f"""<g transform="translate({x} {y})"><rect width="42" height="42" rx="12" fill="{accent}"/><path d="M7 11h8l6 15 7-15h8L25 35h-8zM29 5h9l-3 4h-9z" fill="white"/><text x="53" y="31" fill="{color}" font-size="29" font-weight="700" letter-spacing="-1.7">Vendra</text></g>"""
def form(x,y,w,accent,caption):
 return f"""<g transform="translate({x} {y})">
 <text x="0" y="18" font-size="12" font-weight="700" letter-spacing="2" fill="{accent}">ACESSO À LOJA</text>
 <text x="0" y="65" font-size="37" font-weight="700" letter-spacing="-1.8" fill="#1c2940">Entrar no Vendra</text>
 <text x="0" y="95" font-size="16" fill="#65738a">{caption}</text>
 <text x="0" y="149" font-size="15" font-weight="650" fill="#26334a">E-mail</text>
 <rect y="162" width="{w}" height="50" rx="10" fill="#f8faff" stroke="#cbd5e2"/>
 <text x="15" y="193" font-size="16" fill="#79879b">seu@email.com</text>
 <text x="0" y="253" font-size="15" font-weight="650" fill="#26334a">Senha</text>
 <rect y="266" width="{w}" height="50" rx="10" fill="#f8faff" stroke="#cbd5e2"/>
 <text x="15" y="297" font-size="18" letter-spacing="3" fill="#687990">••••••••</text>
 <path d="M{w-43} 291q11-13 22 0-11 13-22 0z" fill="none" stroke="#687990" stroke-width="1.7"/>
 <circle cx="{w-32}" cy="291" r="3" fill="none" stroke="#687990" stroke-width="1.7"/>
 <rect y="346" width="{w}" height="53" rx="11" fill="{accent}"/>
 <text x="{w/2}" y="379" text-anchor="middle" font-size="17" font-weight="700" fill="white">Entrar na loja  →</text>
 <text x="{w/2}" y="440" text-anchor="middle" font-size="13" fill="#69788c">Acesso fornecido pelo administrador</text>
 </g>"""
def write(name,body):
 (p/name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="840" viewBox="0 0 1440 840">{defs}<g font-family="Segoe UI,Arial,sans-serif">{body}</g></svg>',encoding='utf-8')
write('login-02-atelier.svg',f"""
<rect width="1440" height="840" fill="#f8f5ef"/>
<rect x="0" width="735" height="840" fill="#e9dfd1"/>
<rect x="0" width="735" height="840" fill="url(#dots)" opacity=".5"/>
{logo(42,35,'#342c26','#a67c53')}
<g transform="translate(90 160)">
 <path d="M20 340L225 0l206 340z" fill="#c8ae91"/>
 <path d="M225 0l206 340-54-22L224 62z" fill="#a68a70"/>
 <path d="M76 318L225 62l151 256z" fill="#f2e7d7"/>
 <path d="M113 318l112-194 112 194z" fill="url(#sand)"/>
 <path d="M154 318l71-126 73 126z" fill="#e9dfd1"/>
 <path d="M20 340h411l-54-22H76z" fill="#b49b81"/>
 <path d="M20 340l411 0 85 41H93z" fill="#ad987f" opacity=".27"/>
</g>
<text x="43" y="669" font-size="12" font-weight="700" letter-spacing="2.3" fill="#73593f">GESTÃO COMERCIAL</text>
<text x="42" y="719" font-size="39" font-weight="700" letter-spacing="-1.8" fill="#382c23">Clareza em cada operação.</text>
<text x="43" y="753" font-size="17" fill="#685748">Seu negócio organizado em um só lugar.</text>
{form(857,192,457,'#89623e','Acesse a gestão da sua loja.')}
<text x="1085" y="795" text-anchor="middle" fill="#786f66" font-size="13">Vendra · Gestão comercial</text>
""")
write('login-03-aurora.svg',f"""
<rect width="1440" height="840" fill="url(#dark)"/>
<g fill="none" stroke="#9bdec3" stroke-opacity=".18" stroke-width="2">
<ellipse cx="720" cy="420" rx="720" ry="305" transform="rotate(-17 720 420)"/>
<ellipse cx="720" cy="420" rx="670" ry="275" transform="rotate(-17 720 420)"/>
<ellipse cx="720" cy="420" rx="620" ry="245" transform="rotate(-17 720 420)"/>
<ellipse cx="720" cy="420" rx="570" ry="215" transform="rotate(-17 720 420)"/>
</g>
<path d="M74 442l142-232 142 232-142 232z" fill="url(#mint)" opacity=".85"/>
<path d="M216 210l142 232-142-72-142 72z" fill="#b8ebce" opacity=".55"/>
<path d="M216 370l80 72-80 132-80-132z" fill="#235549"/>
<circle cx="410" cy="170" r="5" fill="#a6e8c9"/>
{logo(43,35,'#e6fff3','#40977d')}
<rect x="516" y="95" width="538" height="650" rx="27" fill="#091b15" opacity=".35" filter="url(#shadow)"/>
<rect x="510" y="85" width="538" height="650" rx="25" fill="#fcfffd" stroke="#b2d7c6"/>
{form(550,169,458,'#247a62','Entre para continuar na sua loja.')}
<text x="779" y="695" text-anchor="middle" font-size="13" fill="#76867e">Vendra · Gestão comercial</text>
<text x="43" y="769" font-size="15" fill="#c1e3d1">Vendas · Ordens · Financeiro</text>
""")
write('login-04-pulso.svg',f"""
<rect width="1440" height="840" fill="#f3f5ff"/>
<rect width="1440" height="98" fill="#fff"/>
<path d="M0 98h1440" stroke="#dce2f0"/>
{logo(45,28,'#202b49','#4059ed')}
<text x="1390" y="57" text-anchor="end" font-size="14" fill="#63718c">Gestão comercial</text>
<rect x="64" y="134" width="710" height="640" rx="26" fill="url(#blue)"/>
<rect x="64" y="134" width="710" height="640" rx="26" fill="url(#dots)"/>
<g transform="translate(130 210) rotate(-12 250 170)" fill="none" stroke="#ced7ff" stroke-opacity=".5" stroke-width="2">
<rect x="0" y="20" width="455" height="240" rx="27"/><rect x="24" y="44" width="455" height="240" rx="27"/>
<rect x="48" y="68" width="455" height="240" rx="27"/><rect x="72" y="92" width="455" height="240" rx="27"/>
</g>
<path d="M218 439l115-90 82 29 144-134" fill="none" stroke="#d6dfff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="559" cy="244" r="9" fill="#fff"/>
<text x="107" y="641" font-size="12" font-weight="700" letter-spacing="2.2" fill="#d8e0ff">VENDRA COMERCIAL</text>
<text x="106" y="690" font-size="39" font-weight="700" letter-spacing="-1.8" fill="#fff">Sua loja em movimento.</text>
<text x="108" y="725" font-size="17" fill="#e3e9ff">Acompanhe vendas e atendimentos.</text>
<rect x="836" y="159" width="540" height="606" rx="23" fill="#fff" stroke="#dce2f0"/>
{form(874,228,464,'#4059ed','Acesse sua conta para continuar.')}
""")

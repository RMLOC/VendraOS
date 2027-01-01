from pathlib import Path
p=Path('propostas')
themes=[
 ('05-esmeralda','#0b211d','#183e34','#8be5b5','#17352c','#a9e9c7'),
 ('06-obsidiana','#10151e','#242d3a','#a8baff','#202835','#c4cfff'),
 ('07-aurora','#17142a','#352754','#c0a5ff','#2a2140','#ded0ff')
]
for name,bg,light,accent,field,muted in themes:
 rings=''
 for i in range(7):
  rings+=f'<ellipse cx="720" cy="420" rx="{375+i*72}" ry="{220+i*35}" transform="rotate(-20 720 420)"/>'
 if name.startswith('06'):
  rings = ''.join(f'<path d="M{-160+i*55} 840L{350+i*70} 0 M{900+i*55} 840L{1410+i*70} 0"/>' for i in range(9))
 elif name.startswith('07'):
  rings = ''.join(f'<path d="M-80 {160+i*72} C300 {20+i*68} 430 {600+i*34} 720 {420+i*44} S1160 {-80+i*72} 1520 {180+i*60}"/>' for i in range(8))
 svg=f"""<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="840" viewBox="0 0 1440 840">
 <defs>
 <linearGradient id="bg" x2="1" y2="1"><stop stop-color="{bg}"/><stop offset="1" stop-color="{light}"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="{accent}" stop-opacity=".20"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>
 <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="{accent}" stroke-opacity=".06"/></pattern>
 </defs>
 <rect width="1440" height="840" fill="url(#bg)"/>
 <rect width="1440" height="840" fill="url(#grid)"/>
 <ellipse cx="720" cy="385" rx="530" ry="400" fill="url(#halo)"/>
 <g fill="none" stroke="{accent}" stroke-opacity=".13" stroke-width="1.5">{rings}</g>
 <g fill="{accent}" opacity=".7"><circle cx="296" cy="421" r="4"/><circle cx="1110" cy="295" r="4"/><circle cx="1152" cy="578" r="3"/></g>
 <g font-family="Segoe UI,Arial,sans-serif">
 <g transform="translate(686 74)">
 <rect width="68" height="68" rx="21" fill="{field}" stroke="{accent}" stroke-opacity=".35"/>
 <path d="M11 20h13l10 23 11-23h13L39 57H28zM45 10h15l-5 6H41z" fill="{accent}"/>
 </g>
 <text x="720" y="184" text-anchor="middle" fill="#f5f7ff" font-size="34" font-weight="700" letter-spacing="-1.8">Vendra</text>
 <text x="720" y="235" text-anchor="middle" fill="#f5f7ff" font-size="31" font-weight="700" letter-spacing="-1.3">Acesse sua loja</text>
 <text x="720" y="264" text-anchor="middle" fill="{muted}" font-size="16">Gestão comercial em um só lugar.</text>
 <g transform="translate(520 309)">
 <text y="15" fill="#f4f6ff" font-size="15" font-weight="600">E-mail</text>
 <rect y="29" width="400" height="52" rx="12" fill="{field}" stroke="{accent}" stroke-opacity=".22"/>
 <text x="16" y="62" fill="{muted}" font-size="16">seu@email.com</text>
 <text y="122" fill="#f4f6ff" font-size="15" font-weight="600">Senha</text>
 <rect y="136" width="400" height="52" rx="12" fill="{field}" stroke="{accent}" stroke-opacity=".22"/>
 <text x="16" y="169" fill="{muted}" font-size="18" letter-spacing="3">••••••••</text>
 <path d="M355 162q11-13 22 0-11 13-22 0z" fill="none" stroke="{muted}" stroke-width="1.8"/>
 <circle cx="366" cy="162" r="3" fill="none" stroke="{muted}" stroke-width="1.8"/>
 <rect y="218" width="400" height="54" rx="12" fill="{accent}"/>
 <text x="200" y="252" text-anchor="middle" fill="{bg}" font-size="17" font-weight="700">Entrar na loja  →</text>
 </g>
 <text x="720" y="636" text-anchor="middle" fill="{muted}" font-size="13">Acesso fornecido pelo administrador</text>
 <path d="M694 750h52" stroke="{accent}" stroke-width="2" stroke-linecap="round" opacity=".65"/>
 <text x="720" y="784" text-anchor="middle" fill="{muted}" font-size="13">Vendra · Gestão comercial</text>
 </g></svg>"""
 (p/f'login-{name}.svg').write_text(svg,encoding='utf-8')

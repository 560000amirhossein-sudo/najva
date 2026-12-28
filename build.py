import sys,re
s=open(sys.argv[1],encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(a[:60],c,n)
    s=s.replace(a,b)
# داده‌های نمایشی و ذخیرهٔ محلی پیام‌ها برداشته می‌شود؛ منبع اصلی سرور است
i=s.index("const chats=[['a'"); j=s.index("let cur='a',reply=null")
s=s[:i]+"const chats=[['s','⭐','پیام‌های ذخیره‌شده']];\nlet data={s:[]};\nconst save=()=>{};\ntry{localStorage.removeItem('ap3d')}catch(e){}\n"+s[j:]
rep("let cur='a',","let cur='s',")
rep("cur='a';$('#app')","cur='s';$('#app')")
rep("chats.splice(4);cur='a'","chats.splice(1);cur='s'")
rep("mine=JSON.parse(localStorage.getItem('ap3c'))||[];","")
rep("const m={id:Date.now(),fresh:1,...o}","const m={id:Date.now()+Math.random(),fresh:1,...o}")
rep("data.s.push({id:Date.now(),t:m.t})","data.s.push({id:Date.now()+Math.random(),t:m.t})")
rep("data[fw].push({...rest,id:Date.now()})","data[fw].push({...rest,id:Date.now()+Math.random()})")
rep("let X={pic:{},name:{},top:{}};","const X=window.apX={pic:{},name:{},top:{}};")
rep("X.pic[key]=c.toDataURL('image/jpeg',.82);store();decorate()","X.pic[key]=c.toDataURL('image/jpeg',.82);store();decorate();window.apSync?.()")
rep("delete X.pic[k];store();decorate();o.remove()","delete X.pic[k];store();decorate();o.remove();window.apSync?.()")
rep("let read={};try{read=JSON.parse(localStorage.getItem('apread'))||{}}catch{}",
    "const read=window.apRead={};try{Object.assign(read,JSON.parse(localStorage.getItem('apread'))||{})}catch{}")
rep("پاک کردن همهٔ پیام‌ها و گروه‌ها","خروج از حساب",2)
rep("نسخهٔ نمایشی. پیام‌ها فقط روی همین دستگاه می‌مونن.","پیام‌رسان آریا پیوند. پیام‌ها روی سرور خودتان نگه‌داری می‌شوند.",2)
rep("i:'نسخهٔ نمایشی'","i:'پیام‌رسان شما'")
rep("</body>",'<script src="net.js"></script>\n</body>')
open(sys.argv[2],'w',encoding='utf-8').write(s)

import { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import { localizedItem } from "../../data/menu";
import {
  fetchMenuAdmin, saveMenuItem, deleteMenuItem, uploadMenuPhoto,
  fetchStations, saveStation, fetchCategories, setCategoryStation,
  type AdminMenuItem, type Station, type MenuCategory,
} from "../../lib/api";
import { toast } from "../Toast";

export default function AdminMenu() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<AdminMenuItem[] | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [cats, setCats] = useState<MenuCategory[]>([]);
  const [editing, setEditing] = useState<AdminMenuItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [stationName, setStationName] = useState("");

  const load = () => {
    setItems(fetchMenuAdmin());
    fetchStations().then(setStations).catch(() => setStations([]));
    fetchCategories().then(setCats).catch(() => setCats([]));
  };
  useEffect(load, []);

  if (!items) return <div className="card pad"><div className="skeleton" style={{ height: 200 }} /></div>;

  const move = async (m: AdminMenuItem, dir: -1 | 1) => {
    const idx = items.findIndex((x) => x.id === m.id);
    const swap = items[idx + dir];
    if (!swap) return;
    await saveMenuItem(m.id, { sort: swap.sort }, false);
    await saveMenuItem(swap.id, { sort: m.sort }, false);
    load();
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    const patch = {
      name: String(fd.get("name")).trim(),
      desc: String(fd.get("desc")).trim(),
      price: Number(fd.get("price")),
      emoji: String(fd.get("emoji") || "🍽️"),
      nameFr: String(fd.get("nameFr") || ""),
      nameAr: String(fd.get("nameAr") || ""),
      descFr: String(fd.get("descFr") || ""),
      descAr: String(fd.get("descAr") || ""),
    };
    try {
      await saveMenuItem(editing.id, patch, isNew, editing.cat);
      const photo = fd.get("photo") as File | null;
      if (photo && photo.size) {
        const url = await uploadMenuPhoto(photo);
        await saveMenuItem(editing.id, { image: url }, false);
      }
      toast("Saved");
      setEditing(null);
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : t("common.error"), "err");
    }
  };

  return (
    <div>
      <div className="row-between wrap-head">
        <h3>Menu</h3>
        <button className="btn btn-primary" onClick={() => { setIsNew(true); setEditing({ id: `new-${Date.now()}`, cat: "coffee", emoji: "🍽️", name: t("adMenu.newItem"), desc: "", price: 0, image: "", hidden: false, sort: 0 }); }}>
          + {t("adMenu.add")}
        </button>
      </div>

      <div className="card pad mt-1">
        {items.map((m) => {
          const loc = localizedItem(m, locale);
          return (
            <div className="row-between item-row" key={m.id}>
              <div>
                <strong>{m.emoji} {loc.name}</strong>
                <span className="muted small"> · {m.price.toFixed(2)} {m.hidden ? `· ${t("adMenu.hidden")}` : ""}</span>
                <div className="muted small">{loc.desc}</div>
              </div>
              <div className="row item-actions">
                <button className="mini-btn" onClick={() => move(m, -1)} disabled={m === items[0]} aria-label={t("adMenu.up")}>↑</button>
                <button className="mini-btn" onClick={() => move(m, 1)} disabled={m === items[items.length - 1]} aria-label={t("adMenu.down")}>↓</button>
                <button className="mini-btn" onClick={() => { setIsNew(false); setEditing(m); }}>{t("adMenu.edit")}</button>
                <button className="mini-btn" onClick={() => saveMenuItem(m.id, { hidden: !m.hidden }, false).then(load).catch(() => toast(t("common.error"), "err"))}>
                  {m.hidden ? t("adMenu.show") : t("adMenu.hide")}
                </button>
                <button className="mini-btn warn" onClick={() => { if (window.confirm(t("adMenu.confirmDelete", { name: m.name }))) deleteMenuItem(m.id).then(load).catch((err) => toast(err.message ?? t("common.error"), "err")); }}>
                  {t("adMenu.delete")}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <h3 className="mt-2">{t("adMenu.catTitle")}</h3>
      <div className="card pad mt-1">
        {cats.map((c) => (
          <div className="row-between" key={c.id}>
            <strong>{c.name}</strong>
            <select
              value={c.stationId ?? ""}
              onChange={(e) => setCategoryStation(c.id, e.target.value || null).then(load).catch(() => toast(t("common.error"), "err"))}
              aria-label={t("adMenu.station")}
            >
              <option value="">{t("adMenu.station")}: —</option>
              {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        ))}
      </div>

      <h3 className="mt-2">{t("adMenu.addStation")}</h3>
      <div className="card pad mt-1">
        {stations.map((s) => (
          <div className="row-between" key={s.id}>
            <strong>{s.name}</strong>
            <button className="mini-btn" onClick={() => { const name = window.prompt(t("adMenu.stationName"), s.name); if (name && name !== s.name) saveStation({ id: s.id, name, type: s.type }).then(load).catch((e2) => toast(e2.message ?? t("common.error"), "err")); }}>
              {t("adMenu.edit")}
            </button>
          </div>
        ))}
        <div className="row mt-1">
          <input
            type="text"
            value={stationName}
            onChange={(e) => setStationName(e.target.value)}
            placeholder={t("adMenu.stationName")}
            style={{ flex: 1 }}
          />
          <button
            className="btn btn-primary"
            disabled={!stationName.trim()}
            onClick={() => saveStation({ name: stationName.trim(), type: "kitchen" }).then(() => { setStationName(""); load(); }).catch((e2) => toast(e2.message ?? t("common.error"), "err"))}
          >
            +
          </button>
        </div>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="reserve-card modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h3>{isNew ? t("adMenu.add") : t("adMenu.edit")}</h3>
            <label>{t("adMenu.name")}<input name="name" defaultValue={editing.name} required /></label>
            <div className="row-2">
              <label>{t("adMenu.nameFr")}<input name="nameFr" defaultValue={editing.nameFr ?? ""} /></label>
              <label>{t("adMenu.nameAr")}<input name="nameAr" defaultValue={editing.nameAr ?? ""} dir="rtl" /></label>
            </div>
            <label>{t("adMenu.desc")}<textarea name="desc" rows={2} defaultValue={editing.desc} /></label>
            <div className="row-2">
              <label>{t("adMenu.descFr")}<textarea name="descFr" rows={2} defaultValue={editing.descFr ?? ""} /></label>
              <label>{t("adMenu.descAr")}<textarea name="descAr" rows={2} defaultValue={editing.descAr ?? ""} dir="rtl" /></label>
            </div>
            <div className="row-2">
              <label>{t("adMenu.price")}<input name="price" type="number" step="0.1" min="0" defaultValue={editing.price} required /></label>
              <label>{t("adMenu.emoji")}<input name="emoji" defaultValue={editing.emoji} /></label>
            </div>
            <label>{t("adMenu.category")}
              <select name="cat" defaultValue={editing.cat} disabled={!isNew}>
                <option value="coffee">Coffee</option>
                <option value="brunch">Brunch</option>
                <option value="dessert">Dessert</option>
              </select>
            </label>
            <label>{t("adMenu.photo")}<input type="file" name="photo" accept="image/*" /></label>
            {editing.image && <img src={editing.image} alt="" className="menu-photo-preview" />}
            <button className="btn btn-primary btn-full">{t("adMenu.save")}</button>
            <button type="button" className="linklike mt-1" onClick={() => setEditing(null)}>{t("common.cancel")}</button>
          </form>
        </div>
      )}
    </div>
  );
}

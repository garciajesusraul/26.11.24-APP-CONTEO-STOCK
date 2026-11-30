#!/usr/bin/env python3
"""
26.11 APP CONTEO STOCK
Importa los nombres alternativos de SpArticulos.xlsx a la tabla nombres_sp de Supabase.

Se corre UNA VEZ desde la compu, después de pegar 06-nombres-sp.sql en Supabase.
La app NO lo usa: no hay botón para esto.

Uso (Windows PowerShell):
    python importar-nombres-sp.py
"""

import json
import os
import re
import time
import unicodedata
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import openpyxl

SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://uwsrekhbcpccutipuwiz.supabase.co")
SUPABASE_KEY = os.environ.get(
    "SUPABASE_KEY", "sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2"
)
RUTA_XLSX = Path(__file__).parent / "Otra fuente de nombres" / "SpArticulos.xlsx"

LOTE = 500
REINTENTOS = 3


def sin_tildes(texto):
    return "".join(
        c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn"
    )


def normalizar_codigo(txt):
    """Igual que fn_norm_codigo() en Supabase y claveCodigo() en la app."""
    s = sin_tildes(str(txt or ""))
    s = s.upper()
    s = re.sub(r"[^A-Z0-9 ]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s[:30]


def clave(txt):
    return normalizar_codigo(txt).replace(" ", "")


def upsert_lote(filas):
    url = f"{SUPABASE_URL}/rest/v1/nombres_sp?on_conflict=codigo_key"
    cuerpo = json.dumps(filas, ensure_ascii=False).encode("utf-8")
    ultimo = ""

    for intento in range(1, REINTENTOS + 1):
        try:
            req = urllib.request.Request(
                url,
                data=cuerpo,
                method="POST",
                headers={
                    "apikey": SUPABASE_KEY,
                    "Authorization": f"Bearer {SUPABASE_KEY}",
                    "Content-Type": "application/json",
                    "Prefer": "resolution=merge-duplicates,return=minimal",
                },
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                if resp.status < 300:
                    return
                ultimo = f"HTTP {resp.status}"
        except Exception as e:
            ultimo = str(e)

        time.sleep(0.8 * intento)

    raise RuntimeError(f"Falló un lote en nombres_sp: {ultimo}")


def contar():
    req = urllib.request.Request(
        f"{SUPABASE_URL}/rest/v1/nombres_sp?select=codigo_key",
        method="HEAD",
        headers={
            "apikey": SUPABASE_KEY,
            "Authorization": f"Bearer {SUPABASE_KEY}",
            "Prefer": "count=exact",
            "Range": "0-0",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        rango = resp.headers.get("Content-Range") or ""
    return rango.split("/")[-1] if "/" in rango else "?"


def main():
    print("26.11 APP CONTEO STOCK · importación de nombres alternativos")
    print(f"Proyecto: {SUPABASE_URL}")
    print(f"Archivo: {RUTA_XLSX}")

    if not RUTA_XLSX.exists():
        raise FileNotFoundError(f"No se encontró {RUTA_XLSX}")

    libro = openpyxl.load_workbook(RUTA_XLSX, read_only=True, data_only=True)
    hoja = libro.active
    filas = hoja.iter_rows(values_only=True)
    encabezado = next(filas)
    print(f"Encabezado: {encabezado}")

    ahora = datetime.now(timezone.utc).isoformat()
    vistos = set()
    registros = []

    for fila in filas:
        codigo = str(fila[0] or "").strip()
        nombre = str(fila[1] or "").strip()
        if not codigo:
            continue
        k = clave(codigo)
        if not k or k in vistos:
            continue
        vistos.add(k)
        registros.append(
            {
                "codigo_key": k,
                "codigo": normalizar_codigo(codigo) or codigo,
                "nombre": nombre or None,
                "actualizado_en": ahora,
            }
        )

    print(f"Artículos válidos: {len(registros):,}")
    total_lotes = (len(registros) + LOTE - 1) // LOTE
    print(f"Subiendo a Supabase en {total_lotes} lotes…")

    arranque = time.time()
    for i in range(total_lotes):
        lote = registros[i * LOTE : (i + 1) * LOTE]
        upsert_lote(lote)
        hechas = min(len(registros), (i + 1) * LOTE)
        if i % 10 == 0 or i == total_lotes - 1:
            pct = round(hechas / len(registros) * 100)
            seg = max(1, round(time.time() - arranque))
            print(f"   {hechas:,} / {len(registros):,} ({pct}%) · {seg}s")

    print(f"\nFilas en nombres_sp: {contar()}")
    print("Listo. La app ya puede mostrar la Descripción alternativa.")


if __name__ == "__main__":
    main()

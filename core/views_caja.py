# core/views_caja.py
from datetime import datetime, time
from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum, Count
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import Pago


class CorteCajaView(APIView):
    """
    GET /api/caja/corte/?fecha=2026-01-21
    GET /api/caja/corte/?inicio=2026-01-21&fin=2026-01-22
    (sin params = hoy)
    """

    def get(self, request):
        fecha = request.query_params.get("fecha")
        inicio = request.query_params.get("inicio")
        fin = request.query_params.get("fin")

        tz = timezone.get_current_timezone()

        try:
            if fecha:
                dt = datetime.strptime(fecha, "%Y-%m-%d").date()
                start = timezone.make_aware(datetime.combine(dt, time.min), tz)
                end = timezone.make_aware(datetime.combine(dt, time.max), tz)

            elif inicio and fin:
                d1 = datetime.strptime(inicio, "%Y-%m-%d").date()
                d2 = datetime.strptime(fin, "%Y-%m-%d").date()
                start = timezone.make_aware(datetime.combine(d1, time.min), tz)
                end = timezone.make_aware(datetime.combine(d2, time.max), tz)

            else:
                today = timezone.localdate()
                start = timezone.make_aware(datetime.combine(today, time.min), tz)
                end = timezone.make_aware(datetime.combine(today, time.max), tz)

        except ValueError:
            return Response(
                {"error": "Formato de fecha inválido. Usa YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST
            )

        qs = Pago.objects.select_related("pedido").filter(
            pagado_en__isnull=False,
            pagado_en__range=(start, end)
        )

        total_ventas = qs.aggregate(s=Sum("total"))["s"] or Decimal("0.00")
        total_cambio = qs.aggregate(s=Sum("cambio"))["s"] or Decimal("0.00")
        pedidos_pagados = qs.count()

        por_metodo = (
            qs.values("metodo")
              .annotate(total=Sum("total"), cantidad=Count("id"))
              .order_by("metodo")
        )

        promedio_ticket = (total_ventas / pedidos_pagados) if pedidos_pagados else Decimal("0.00")

        return Response({
            "rango": {"inicio": start.isoformat(), "fin": end.isoformat()},
            "resumen": {
                "total_ventas": str(total_ventas),
                "pedidos_pagados": pedidos_pagados,
                "promedio_ticket": str(promedio_ticket),
                "total_cambio": str(total_cambio),
            },
            "por_metodo": list(por_metodo),
        }, status=status.HTTP_200_OK)

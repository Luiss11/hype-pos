# core/views_public.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .models import CategoriaProducto
from .serializers import CategoriaProductoConProductosSerializer

class PublicMenuView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        categorias = CategoriaProducto.objects.all().prefetch_related("productos")
        data = CategoriaProductoConProductosSerializer(categorias, many=True).data
        return Response({"categorias": data}, status=status.HTTP_200_OK)

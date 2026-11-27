
import django.core.validators
import django.db.models.deletion

from decimal import Decimal
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [

        (
            'tienda',
            '0004_producto_descuento_producto_en_promocion'
        ),

        migrations.swappable_dependency(
            settings.AUTH_USER_MODEL
        ),

    ]

    operations = [

        # ==========================================
        # CREAR TABLA DE PEDIDOS
        # ==========================================

        migrations.CreateModel(

            name='Pedido',

            fields=[

                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID'
                    )
                ),

                (
                    'nombre_cliente',
                    models.CharField(
                        max_length=150
                    )
                ),

                (
                    'fecha',
                    models.DateTimeField(
                        auto_now_add=True
                    )
                ),

                (
                    'subtotal',
                    models.DecimalField(
                        max_digits=18,
                        decimal_places=2,
                        default=Decimal('0.00'),
                        validators=[
                            django.core.validators.MinValueValidator(0)
                        ]
                    )
                ),

                (
                    'descuento',
                    models.DecimalField(
                        max_digits=18,
                        decimal_places=2,
                        default=Decimal('0.00'),
                        validators=[
                            django.core.validators.MinValueValidator(0)
                        ]
                    )
                ),

                (
                    'total',
                    models.DecimalField(
                        max_digits=18,
                        decimal_places=2,
                        default=Decimal('0.00'),
                        validators=[
                            django.core.validators.MinValueValidator(0)
                        ]
                    )
                ),

                (
                    'usuario',
                    models.ForeignKey(
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name='pedidos',
                        to=settings.AUTH_USER_MODEL
                    )
                ),

            ],

            options={

                'verbose_name': 'Pedido',

                'verbose_name_plural': 'Pedidos',

                'ordering': ['-fecha'],

            },

        ),


        # ==========================================
        # CREAR TABLA DE DETALLES DE PEDIDOS
        # ==========================================

        migrations.CreateModel(

            name='DetallePedido',

            fields=[

                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID'
                    )
                ),

                (
                    'nombre_producto',
                    models.CharField(
                        max_length=100
                    )
                ),

                (
                    'cantidad',
                    models.PositiveIntegerField(
                        validators=[
                            django.core.validators.MinValueValidator(1)
                        ]
                    )
                ),

                (
                    'precio_original',
                    models.DecimalField(
                        max_digits=10,
                        decimal_places=2,
                        validators=[
                            django.core.validators.MinValueValidator(0)
                        ]
                    )
                ),

                (
                    'precio_unitario',
                    models.DecimalField(
                        max_digits=10,
                        decimal_places=2,
                        validators=[
                            django.core.validators.MinValueValidator(0)
                        ]
                    )
                ),

                (
                    'descuento',
                    models.PositiveIntegerField(
                        default=0,
                        validators=[
                            django.core.validators.MinValueValidator(0),
                            django.core.validators.MaxValueValidator(100)
                        ]
                    )
                ),

                (
                    'subtotal',
                    models.DecimalField(
                        max_digits=18,
                        decimal_places=2,
                        validators=[
                            django.core.validators.MinValueValidator(0)
                        ]
                    )
                ),

                (
                    'pedido',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='detalles',
                        to='tienda.pedido'
                    )
                ),

                (
                    'producto',
                    models.ForeignKey(
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name='detalles_pedido',
                        to='tienda.producto'
                    )
                ),

            ],

            options={

                'verbose_name': 'Detalle de pedido',

                'verbose_name_plural': 'Detalles de pedidos',

            },

        ),

    ]

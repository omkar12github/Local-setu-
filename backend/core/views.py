from .districts import JHARKHAND_DISTRICTS

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .api_security import ClientThrottle, LoginBurstThrottle, RefreshThrottle

from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .serializers import (
    UserSerializer,
    RegisterSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
)


# ==========================================
# HEALTH CHECK API
# ==========================================

@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):

    return Response({
        "success": True,
        "message": "LocalSetu API is running successfully",
        "project": "LocalSetu",
        "version": "1.0.0",
        "districts": list(JHARKHAND_DISTRICTS)
    })


# ==========================================
# USER REGISTRATION API
# ==========================================

class RegisterView(APIView):

    authentication_classes = []

    permission_classes = [AllowAny]

    throttle_classes = [ClientThrottle]

    throttle_scope = "register"

    def post(self, request):

        serializer = RegisterSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        user = serializer.save()

        return Response({

            "success": True,

            "message": "Account created successfully",

            "user": UserSerializer(user).data

        }, status=status.HTTP_201_CREATED)


# ==========================================
# USER LOGIN API
# ==========================================

class LoginView(TokenObtainPairView):

    serializer_class = LoginSerializer

    throttle_classes = [ClientThrottle, LoginBurstThrottle]

    throttle_scope = "login"


class LimitedRefreshView(TokenRefreshView):
    throttle_classes = [RefreshThrottle]


# ==========================================
# USER PROFILE API
# ==========================================

class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        return Response({
            "success": True,
            "user": UserSerializer(request.user).data
        }, status=status.HTTP_200_OK)

    def patch(self, request):

        if request.user.role != "user":
            return Response({
                "success": False,
                "message": "Profile editing is currently available for individual users only."
            }, status=status.HTTP_403_FORBIDDEN)

        serializer = ProfileUpdateSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(
            raise_exception=True
        )

        new_phone = serializer.validated_data.get(
            "phone",
            request.user.phone
        )

        if new_phone != request.user.phone:

            user = serializer.save(
                is_verified=False
            )

        else:

            user = serializer.save()

        return Response({
            "success": True,
            "message": "Profile updated successfully",
            "user": UserSerializer(user).data
        }, status=status.HTTP_200_OK)



# ==========================================
# USER LOGOUT API
# ==========================================

class LogoutView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        refresh_token = request.data.get("refresh")

        if not isinstance(refresh_token, str) or not refresh_token:

            return Response({

                "success": False,

                "message": "Refresh token is required."

            }, status=status.HTTP_400_BAD_REQUEST)

        try:

            token = RefreshToken(refresh_token)

            if str(token.get("user_id")) != str(request.user.id):

                return Response({

                    "success": False,

                    "message": "Invalid refresh token."

                }, status=status.HTTP_403_FORBIDDEN)

            token.blacklist()

        except TokenError:

            return Response({

                "success": False,

                "message": "Invalid or expired refresh token."

            }, status=status.HTTP_400_BAD_REQUEST)

        return Response({

            "success": True,

            "message": "Logout successful"

        }, status=status.HTTP_200_OK)

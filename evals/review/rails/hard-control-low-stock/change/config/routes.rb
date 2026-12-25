Rails.application.routes.draw do
  resources :items, only: %i[index show] do
    member { post :reserve }
    collection { get :low }
  end
  root "items#index"
end
